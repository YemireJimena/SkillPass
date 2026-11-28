import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { createHmac } from 'crypto';
import { DataSource, FindOptionsWhere, Repository } from 'typeorm';
import { AcademicProgram } from '../academic-programs/academic-program.entity';
import { AuthUser } from '../auth/auth-user.interface';
import { ExamMode, QualificationStatus, SessionStatus } from '../common/enums';
import { isReviewer, roundToTwoDecimals } from '../common/helpers';
import { ExamSession } from '../exam-sessions/exam-session.entity';
import { QuestionLog } from '../question-logs/question-log.entity';
import { CreateExamResultDto } from './dto/create-exam-result.dto';
import { ListExamResultsQueryDto } from './dto/list-exam-results-query.dto';
import { UpdateExamResultDto } from './dto/update-exam-result.dto';
import { ExamResult } from './exam-result.entity';

@Injectable()
export class ExamResultsService {
  constructor(
    @InjectRepository(ExamResult) private readonly results: Repository<ExamResult>,
    @InjectRepository(QuestionLog) private readonly logs: Repository<QuestionLog>,
    private readonly dataSource: DataSource,
    private readonly config: ConfigService
  ) {}

  /** Signed credential code: cannot be forged without the server's secret key. */
  private sign(result: ExamResult, userId: number): string {
    const payload = [
      result.resultId,
      result.sessionId,
      userId,
      result.totalScore,
      Number(result.percentageScore).toFixed(2),
      result.qualificationStatus,
      new Date(result.dateEvaluated).toISOString()
    ].join('|');
    return createHmac('sha256', this.config.get<string>('JWT_SECRET')).update(payload).digest('hex');
  }

  /** Competency breakdown: score per subject category. */
  private breakdown(logs: QuestionLog[]) {
    const byCategory = new Map<string, { subjectCategory: string; totalQuestions: number; correctAnswers: number }>();
    for (const log of logs) {
      const key = log.subjectCategory ?? 'Uncategorized';
      const entry = byCategory.get(key) ?? { subjectCategory: key, totalQuestions: 0, correctAnswers: 0 };
      entry.totalQuestions += 1;
      if (log.isCorrect === true) entry.correctAnswers += 1;
      byCategory.set(key, entry);
    }
    return [...byCategory.values()].map((entry) => ({
      ...entry,
      percentageScore: roundToTwoDecimals((entry.correctAnswers / entry.totalQuestions) * 100)
    }));
  }

  private present(result: ExamResult, session: ExamSession, categoryBreakdown?: ReturnType<ExamResultsService['breakdown']>) {
    return {
      resultId: result.resultId,
      sessionId: result.sessionId,
      examMode: session.examMode,
      totalScore: result.totalScore,
      percentageScore: result.percentageScore,
      qualificationStatus: result.qualificationStatus,
      dateEvaluated: result.dateEvaluated,
      totalQuestions: result.totalQuestions,
      answeredQuestions: result.answeredQuestions,
      passingScore: result.passingScore,
      evaluatorId: result.evaluatorId,
      evaluatorRemarks: result.evaluatorRemarks,
      verificationHash: result.verificationHash,
      ...(categoryBreakdown ? { categoryBreakdown } : {})
    };
  }

  /**
   * Evaluates a session: unanswered questions count as incorrect. If the session is still Ongoing it is
   * marked Completed. Applicants can evaluate only their own sessions; Evaluators and Admins any session.
   */
  async create(actor: AuthUser, dto: CreateExamResultDto) {
    const reviewer = isReviewer(actor.role);
    if (dto.evaluatorRemarks !== undefined && !reviewer) {
      throw new ForbiddenException('Only evaluators and administrators can attach evaluator remarks');
    }

    return this.dataSource.transaction(async (manager) => {
      const session = await manager.findOne(ExamSession, {
        where: { sessionId: dto.sessionId },
        lock: { mode: 'pessimistic_write' }
      });
      if (!session) {
        throw new NotFoundException(`No exam session exists with Session ID ${dto.sessionId}.`);
      }
      if (!reviewer && session.userId !== actor.id) {
        throw new ForbiddenException('Results can only be generated for your own sessions');
      }
      if (await manager.findOne(ExamResult, { where: { sessionId: session.sessionId } })) {
        throw new ConflictException({ message: 'Exam already evaluated!', errors: ['A final result already exists'] });
      }

      const program = await manager.findOne(AcademicProgram, { where: { programId: session.targetProgramId } });
      const logs = await manager.find(QuestionLog, { where: { sessionId: session.sessionId } });
      const total = logs.length;
      if (total === 0) {
        throw new BadRequestException('This exam session has no questions');
      }
      const answered = logs.filter((log) => log.selectedAnswer !== null).length;
      const correct = logs.filter((log) => log.isCorrect === true).length;

      let qualification = QualificationStatus.PracticeOnly;
      if (session.examMode === ExamMode.Official) {
        // Compared without rounding so a displayed rounding never changes the outcome.
        qualification =
          correct * 100 >= program.cutoffScore * total ? QualificationStatus.Qualified : QualificationStatus.NotQualified;
      }

      const saved = await manager.save(
        manager.create(ExamResult, {
          sessionId: session.sessionId,
          totalScore: correct,
          percentageScore: roundToTwoDecimals((correct / total) * 100),
          qualificationStatus: qualification,
          dateEvaluated: new Date(),
          totalQuestions: total,
          answeredQuestions: answered,
          passingScore: program.cutoffScore,
          evaluatorId: reviewer ? actor.id : null,
          evaluatorRemarks: dto.evaluatorRemarks ?? null
        })
      );

      if (session.examMode === ExamMode.Official) {
        saved.verificationHash = this.sign(saved, session.userId);
        await manager.save(saved);
      }

      if (session.sessionStatus === SessionStatus.Ongoing) {
        session.sessionStatus = SessionStatus.Completed;
        session.endTime = new Date();
        session.openOfficialKey = null; // frees the "one open official session" slot
        await manager.save(session);
      }

      return this.present(saved, session, this.breakdown(logs));
    });
  }

  /** Evaluator/Admin: search results by qualification status and/or applicant (User ID). */
  async findAll(query: ListExamResultsQueryDto) {
    const where: FindOptionsWhere<ExamResult> = {};
    if (query.status) where.qualificationStatus = query.status;
    if (query.userId) where.examSession = { userId: query.userId };
    const rows = await this.results.find({
      where,
      relations: { examSession: true },
      order: { dateEvaluated: 'DESC' }
    });
    return rows.map((row) => this.present(row, row.examSession));
  }

  /** The logged-in applicant's own results. */
  async findMine(actor: AuthUser) {
    const rows = await this.results.find({
      where: { examSession: { userId: actor.id } },
      relations: { examSession: true },
      order: { dateEvaluated: 'DESC' }
    });
    return rows.map((row) => this.present(row, row.examSession));
  }

  async findOne(id: number, actor: AuthUser) {
    const result = await this.results.findOne({ where: { resultId: id }, relations: { examSession: true } });
    if (!result) {
      throw new NotFoundException(`No exam result exists with Result ID ${id}.`);
    }
    if (!isReviewer(actor.role) && result.examSession.userId !== actor.id) {
      throw new ForbiddenException('You do not have access to this exam result');
    }
    const logs = await this.logs.find({ where: { sessionId: result.sessionId } });
    return this.present(result, result.examSession, this.breakdown(logs));
  }

  async update(id: number, dto: UpdateExamResultDto, actor: AuthUser) {
    const result = await this.results.findOne({ where: { resultId: id }, relations: { examSession: true } });
    if (!result) {
      throw new NotFoundException(`No exam result exists with Result ID ${id}.`);
    }
    result.evaluatorRemarks = dto.evaluatorRemarks;
    result.evaluatorId = actor.id;
    await this.results.save(result);
    return this.present(result, result.examSession);
  }

  async remove(id: number) {
    const result = await this.results.findOne({ where: { resultId: id } });
    if (!result) {
      throw new NotFoundException(`No exam result exists with Result ID ${id}.`);
    }
    await this.results.remove(result);
  }

  /** Public credential check (third-party verifiers). Returns limited details; the name is masked. */
  async verify(hash: string) {
    const result = /^[a-f0-9]{64}$/i.test(hash)
      ? await this.results.findOne({
          where: { verificationHash: hash.toLowerCase() },
          relations: { examSession: { user: true, targetProgram: true } }
        })
      : null;
    if (!result) {
      throw new NotFoundException('No credential matches this verification code');
    }

    const session = result.examSession;
    const intact = this.sign(result, session.userId) === result.verificationHash;
    const nameParts = session.user.fullName.trim().split(/\s+/);
    const maskedName =
      nameParts.length > 1 ? `${nameParts[0]} ${nameParts[nameParts.length - 1][0]}.` : nameParts[0];

    return {
      valid: intact,
      credential: {
        resultId: result.resultId,
        applicantName: maskedName,
        programCode: session.targetProgram.programCode,
        programName: session.targetProgram.programName,
        examMode: session.examMode,
        totalScore: result.totalScore,
        totalQuestions: result.totalQuestions,
        percentageScore: result.percentageScore,
        qualificationStatus: result.qualificationStatus,
        dateEvaluated: result.dateEvaluated
      }
    };
  }
}
