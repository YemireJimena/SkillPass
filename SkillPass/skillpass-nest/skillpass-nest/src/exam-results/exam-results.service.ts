import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, FindOptionsWhere, Repository } from 'typeorm';
import { AcademicProgram } from '../academic-programs/academic-program.entity';
import { AuthUser } from '../auth/auth-user.interface';
import { ExamMode, QualificationStatus, SessionStatus } from '../common/enums';
import { isReviewer, toPage } from '../common/helpers';
import { ExamSession } from '../exam-sessions/exam-session.entity';
import { QuestionLog } from '../question-logs/question-log.entity';
import { CreateExamResultDto } from './dto/create-exam-result.dto';
import { ListExamResultsQueryDto } from './dto/list-exam-results-query.dto';
import { UpdateExamResultDto } from './dto/update-exam-result.dto';
import { ExamResult } from './exam-result.entity';

const roundToTwoDecimals = (value: number) => Math.round(value * 100) / 100;

@Injectable()
export class ExamResultsService {
  constructor(
    @InjectRepository(ExamResult) private readonly results: Repository<ExamResult>,
    private readonly dataSource: DataSource
  ) {}

  /**
   * Finalizes a session: unanswered questions count as incorrect.
   * Applicants can finalize only their own sessions; Evaluators and Admins can finalize any.
   */
  async create(actor: AuthUser, dto: CreateExamResultDto) {
    const reviewer = isReviewer(actor.role);
    if (dto.evaluatorRemarks !== undefined && !reviewer) {
      throw new ForbiddenException('Only evaluators and administrators can attach evaluator remarks');
    }

    return this.dataSource.transaction(async (manager) => {
      const session = await manager.findOne(ExamSession, {
        where: { id: dto.examSessionId },
        lock: { mode: 'pessimistic_write' }
      });
      if (!session) {
        throw new NotFoundException(`Exam session ${dto.examSessionId} not found`);
      }
      if (!reviewer && session.userId !== actor.id) {
        throw new ForbiddenException('Results can only be generated for your own sessions');
      }
      if (session.status === SessionStatus.Completed) {
        throw new ConflictException('A result has already been generated for this exam session');
      }

      const program = await manager.findOne(AcademicProgram, { where: { id: session.academicProgramId } });
      const logs = await manager.find(QuestionLog, { where: { examSessionId: session.id } });
      const total = logs.length;
      if (total === 0) {
        throw new BadRequestException('This exam session has no questions');
      }
      const answered = logs.filter((log) => log.selectedAnswer !== null).length;
      const correct = logs.filter((log) => log.isCorrect === true).length;

      let qualification = QualificationStatus.PracticeOnly;
      if (session.mode === ExamMode.Official) {
        // Compared without rounding so a displayed rounding never changes the outcome.
        qualification =
          correct * 100 >= program.passingScore * total
            ? QualificationStatus.Qualified
            : QualificationStatus.NotQualified;
      }

      const result = await manager.save(
        manager.create(ExamResult, {
          examSessionId: session.id,
          userId: session.userId,
          totalQuestions: total,
          answeredQuestions: answered,
          correctAnswers: correct,
          scorePercentage: roundToTwoDecimals((correct / total) * 100),
          passingScore: program.passingScore,
          qualificationStatus: qualification,
          evaluatorId: reviewer ? actor.id : null,
          evaluatorRemarks: dto.evaluatorRemarks ?? null
        })
      );

      session.status = SessionStatus.Completed;
      session.completedAt = new Date();
      session.openOfficialKey = null; // frees the "one open official session" slot
      await manager.save(session);

      return { ...result, mode: session.mode, academicProgramId: program.id };
    });
  }

  async findAll(actor: AuthUser, query: ListExamResultsQueryDto) {
    const where: FindOptionsWhere<ExamResult> = {};
    if (!isReviewer(actor.role)) where.userId = actor.id;
    if (query.qualificationStatus) where.qualificationStatus = query.qualificationStatus;

    const [items, total] = await this.results.findAndCount({
      where,
      order: { createdAt: 'DESC' },
      skip: (query.page - 1) * query.limit,
      take: query.limit
    });
    return toPage(items, total, query.page, query.limit);
  }

  async findOne(id: string, actor: AuthUser) {
    const result = await this.results.findOne({ where: { id } });
    if (!result) {
      throw new NotFoundException(`Exam result ${id} not found`);
    }
    if (!isReviewer(actor.role) && result.userId !== actor.id) {
      throw new ForbiddenException('You do not have access to this exam result');
    }
    return result;
  }

  async update(id: string, dto: UpdateExamResultDto, actor: AuthUser) {
    const result = await this.results.findOne({ where: { id } });
    if (!result) {
      throw new NotFoundException(`Exam result ${id} not found`);
    }
    result.evaluatorRemarks = dto.evaluatorRemarks;
    result.evaluatorId = actor.id;
    return this.results.save(result);
  }

  async remove(id: string) {
    const result = await this.results.findOne({ where: { id } });
    if (!result) {
      throw new NotFoundException(`Exam result ${id} not found`);
    }
    await this.results.remove(result);
  }
}
