import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { createHash } from 'crypto';
import { DataSource, FindOptionsWhere, Repository } from 'typeorm';
import { AcademicProgram } from '../academic-programs/academic-program.entity';
import { AuthUser } from '../auth/auth-user.interface';
import { ExamMode, SessionStatus } from '../common/enums';
import { isDuplicateEntry, isReviewer } from '../common/helpers';
import { QuestionBankService } from '../question-bank/question-bank.service';
import { QuestionLog } from '../question-logs/question-log.entity';
import { CreateExamSessionDto } from './dto/create-exam-session.dto';
import { ListExamSessionsQueryDto } from './dto/list-exam-sessions-query.dto';
import { UpdateExamSessionDto } from './dto/update-exam-session.dto';
import { ExamSession } from './exam-session.entity';

@Injectable()
export class ExamSessionsService {
  constructor(
    @InjectRepository(ExamSession) private readonly sessions: Repository<ExamSession>,
    @InjectRepository(AcademicProgram) private readonly programs: Repository<AcademicProgram>,
    @InjectRepository(QuestionLog) private readonly logs: Repository<QuestionLog>,
    private readonly dataSource: DataSource,
    private readonly questionBank: QuestionBankService
  ) {}

  /** Correct answers are only included when `reveal` is true (never for an exam taker mid-exam). */
  private present(session: ExamSession, program: AcademicProgram, logs: QuestionLog[], reveal: boolean) {
    const remainingSeconds =
      session.expiresAt && session.sessionStatus === SessionStatus.Ongoing
        ? Math.max(0, Math.floor((new Date(session.expiresAt).getTime() - Date.now()) / 1000))
        : null;

    return {
      sessionId: session.sessionId,
      userId: session.userId,
      targetProgramId: session.targetProgramId,
      examMode: session.examMode,
      startTime: session.startTime,
      endTime: session.endTime,
      sessionStatus: session.sessionStatus,
      expiresAt: session.expiresAt,
      remainingSeconds, // null for un-timed practice sessions and finished sessions
      targetProgram: {
        programId: program.programId,
        programCode: program.programCode,
        programName: program.programName,
        cutoffScore: program.cutoffScore,
        timeLimitMinutes: program.timeLimitMinutes
      },
      questions: [...logs]
        .sort((a, b) => a.questionIndex - b.questionIndex)
        .map((log) => ({
          logId: log.logId,
          externalQuestionId: log.externalQuestionId,
          questionIndex: log.questionIndex,
          questionText: log.questionText,
          subjectCategory: log.subjectCategory,
          difficulty: log.difficulty,
          options: log.options,
          selectedAnswer: log.selectedAnswer,
          ...(reveal ? { isCorrect: log.isCorrect, correctAnswer: log.correctAnswer } : {})
        }))
    };
  }

  async create(actor: AuthUser, dto: CreateExamSessionDto) {
    // Broken Object Level Authorization guard: you cannot start a session for someone else.
    if (dto.userId !== undefined && dto.userId !== actor.id) {
      throw new ForbiddenException('You can only start exam sessions for yourself');
    }

    const program = await this.programs.findOne({ where: { programId: dto.targetProgramId } });
    if (!program) {
      throw new NotFoundException(`No academic program exists with Program ID ${dto.targetProgramId}.`);
    }

    if (dto.examMode === ExamMode.Official) {
      const open = await this.sessions.findOne({
        where: {
          userId: actor.id,
          targetProgramId: program.programId,
          examMode: ExamMode.Official,
          sessionStatus: SessionStatus.Ongoing
        }
      });
      if (open) {
        throw new ConflictException({
          message: 'An official session for this program is already in progress',
          errors: [`Finalize session ${open.sessionId} (PATCH /exam-sessions/${open.sessionId}) before starting a new one.`]
        });
      }
    }

    // The external call happens before the transaction so no DB connection is held while waiting.
    const questions = await this.questionBank.fetchQuestions({
      amount: program.questionCount,
      category: program.questionBankCategory,
      difficulty: program.difficulty
    });

    try {
      const { session, logs } = await this.dataSource.transaction(async (manager) => {
        const startTime = new Date();
        const isOfficial = dto.examMode === ExamMode.Official;
        const createdSession = await manager.save(
          manager.create(ExamSession, {
            userId: actor.id,
            targetProgramId: program.programId,
            examMode: dto.examMode,
            sessionStatus: SessionStatus.Ongoing,
            startTime,
            endTime: null,
            expiresAt: isOfficial ? new Date(startTime.getTime() + program.timeLimitMinutes * 60 * 1000) : null,
            openOfficialKey: isOfficial ? `${actor.id}:${program.programId}` : null
          })
        );

        const usedIds = new Set<string>();
        const createdLogs = await manager.save(
          questions.map((question, index) => {
            let externalQuestionId = `QTDB-${createHash('sha1').update(question.questionText).digest('hex').slice(0, 8)}`;
            if (usedIds.has(externalQuestionId)) externalQuestionId = `${externalQuestionId}-${index}`;
            usedIds.add(externalQuestionId);
            return manager.create(QuestionLog, {
              sessionId: createdSession.sessionId,
              externalQuestionId,
              questionIndex: index,
              questionText: question.questionText,
              subjectCategory: question.category,
              difficulty: question.difficulty,
              correctAnswer: question.correctAnswer,
              options: question.options
            });
          })
        );
        return { session: createdSession, logs: createdLogs };
      });
      return this.present(session, program, logs, false);
    } catch (error) {
      if (isDuplicateEntry(error) && dto.examMode === ExamMode.Official) {
        throw new ConflictException('An official session for this program is already in progress');
      }
      throw error;
    }
  }

  findAll(actor: AuthUser, query: ListExamSessionsQueryDto) {
    const where: FindOptionsWhere<ExamSession> = {};
    if (!isReviewer(actor.role)) where.userId = actor.id;
    if (query.sessionStatus) where.sessionStatus = query.sessionStatus;
    if (query.examMode) where.examMode = query.examMode;
    return this.sessions.find({ where, order: { startTime: 'DESC' } });
  }

  async findOne(id: number, actor: AuthUser) {
    const session = await this.sessions.findOne({ where: { sessionId: id } });
    if (!session) {
      throw new NotFoundException(`No active or historical exam session found with Session ID ${id}.`);
    }
    const reviewer = isReviewer(actor.role);
    if (!reviewer && session.userId !== actor.id) {
      throw new ForbiddenException('You do not have access to this exam session');
    }
    const program = await this.programs.findOne({ where: { programId: session.targetProgramId } });
    const logs = await this.logs.find({ where: { sessionId: id }, order: { questionIndex: 'ASC' } });
    // Answers are revealed to reviewers, and to the owner once the session is Completed.
    return this.present(session, program, logs, reviewer || session.sessionStatus === SessionStatus.Completed);
  }

  /** PATCH: mark the session Completed. The server records EndTime. */
  update(id: number, _dto: UpdateExamSessionDto, actor: AuthUser) {
    return this.dataSource.transaction(async (manager) => {
      const session = await manager.findOne(ExamSession, {
        where: { sessionId: id },
        lock: { mode: 'pessimistic_write' }
      });
      if (!session) {
        throw new NotFoundException(`No active or historical exam session found with Session ID ${id}.`);
      }
      if (!isReviewer(actor.role) && session.userId !== actor.id) {
        throw new ForbiddenException('You do not have access to this exam session');
      }
      if (session.sessionStatus === SessionStatus.Completed) {
        throw new BadRequestException({
          message: 'Invalid status transition',
          errors: [`Cannot update session status: Session is already marked as 'Completed'.`]
        });
      }
      session.sessionStatus = SessionStatus.Completed;
      session.endTime = new Date();
      session.openOfficialKey = null; // frees the "one open official session" slot
      return manager.save(session);
    });
  }

  async remove(id: number) {
    const session = await this.sessions.findOne({ where: { sessionId: id } });
    if (!session) {
      throw new NotFoundException(`No exam session exists with Session ID ${id}.`);
    }
    await this.sessions.remove(session); // question logs and the result are deleted by cascade
  }
}
