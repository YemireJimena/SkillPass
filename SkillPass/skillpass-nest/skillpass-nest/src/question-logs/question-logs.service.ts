import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { AuthUser } from '../auth/auth-user.interface';
import { ExamMode, SessionStatus } from '../common/enums';
import { isReviewer } from '../common/helpers';
import { ExamSession } from '../exam-sessions/exam-session.entity';
import { CreateQuestionLogDto } from './dto/create-question-log.dto';
import { ListQuestionLogsQueryDto } from './dto/list-question-logs-query.dto';
import { UpdateQuestionLogDto } from './dto/update-question-log.dto';
import { QuestionLog } from './question-log.entity';

@Injectable()
export class QuestionLogsService {
  constructor(
    @InjectRepository(QuestionLog) private readonly logs: Repository<QuestionLog>,
    private readonly dataSource: DataSource
  ) {}

  private present(log: QuestionLog, reveal: boolean) {
    const base = {
      logId: log.logId,
      sessionId: log.sessionId,
      externalQuestionId: log.externalQuestionId,
      questionIndex: log.questionIndex,
      questionText: log.questionText,
      subjectCategory: log.subjectCategory,
      difficulty: log.difficulty,
      options: log.options,
      selectedAnswer: log.selectedAnswer,
      answeredAt: log.answeredAt
    };
    return reveal ? { ...base, isCorrect: log.isCorrect, correctAnswer: log.correctAnswer } : base;
  }

  private canReveal(actor: AuthUser, session: ExamSession) {
    return isReviewer(actor.role) || session.sessionStatus === SessionStatus.Completed;
  }

  /** Records (or, in Practice mode, changes) the answer to one question of a session. */
  private submit(userId: number, sessionId: number, externalQuestionId: string, selectedAnswer: string) {
    return this.dataSource.transaction(async (manager) => {
      // The row lock serializes answers against result finalization for the same session.
      const session = await manager.findOne(ExamSession, {
        where: { sessionId },
        lock: { mode: 'pessimistic_write' }
      });
      if (!session) {
        throw new NotFoundException(`No exam session exists with Session ID ${sessionId}.`);
      }
      if (session.userId !== userId) {
        throw new ForbiddenException('Answers can only be recorded by the session owner');
      }
      if (session.sessionStatus === SessionStatus.Completed) {
        throw new ConflictException('Exam session is already completed; no further answers can be recorded');
      }
      if (session.expiresAt && Date.now() > new Date(session.expiresAt).getTime()) {
        throw new ConflictException(
          'Exam session time has expired; finalize it via PATCH /exam-sessions/:id or POST /exam-results'
        );
      }

      const log = await manager.findOne(QuestionLog, {
        where: { sessionId, externalQuestionId },
        lock: { mode: 'pessimistic_write' }
      });
      if (!log) {
        throw new NotFoundException(`Question '${externalQuestionId}' is not part of this session.`);
      }
      if (log.selectedAnswer !== null && session.examMode === ExamMode.Official) {
        throw new ConflictException('This question was already answered; answers cannot be changed in Official sessions');
      }
      if (!log.options.includes(selectedAnswer)) {
        throw new BadRequestException('selectedAnswer must exactly match one of the options provided for this question');
      }

      log.selectedAnswer = selectedAnswer;
      log.isCorrect = selectedAnswer === log.correctAnswer;
      log.answeredAt = new Date();
      await manager.save(log);

      const response: Record<string, unknown> = {
        logId: log.logId,
        sessionId: log.sessionId,
        externalQuestionId: log.externalQuestionId,
        subjectCategory: log.subjectCategory,
        selectedAnswer: log.selectedAnswer,
        answeredAt: log.answeredAt
      };
      // Immediate feedback is a Practice-mode feature only.
      if (session.examMode === ExamMode.Practice) {
        response.correctAnswer = log.correctAnswer;
        response.isCorrect = log.isCorrect;
      }
      return response;
    });
  }

  create(actor: AuthUser, dto: CreateQuestionLogDto) {
    return this.submit(actor.id, dto.sessionId, dto.externalQuestionId, dto.selectedAnswer);
  }

  async findAll(actor: AuthUser, query: ListQuestionLogsQueryDto) {
    const qb = this.logs
      .createQueryBuilder('log')
      .innerJoinAndSelect('log.examSession', 'session')
      .orderBy('log.sessionId', 'ASC')
      .addOrderBy('log.questionIndex', 'ASC');

    if (!isReviewer(actor.role)) {
      qb.where('session.userId = :userId', { userId: actor.id });
    }
    if (query.sessionId) {
      qb.andWhere('log.sessionId = :sessionId', { sessionId: query.sessionId });
    }

    const rows = await qb.getMany();
    return rows.map((log) => this.present(log, this.canReveal(actor, log.examSession)));
  }

  async findOne(id: number, actor: AuthUser) {
    const log = await this.logs.findOne({ where: { logId: id }, relations: { examSession: true } });
    if (!log) {
      throw new NotFoundException(`No question log exists with Log ID ${id}.`);
    }
    if (!isReviewer(actor.role) && log.examSession.userId !== actor.id) {
      throw new ForbiddenException('You do not have access to this question log');
    }
    return this.present(log, this.canReveal(actor, log.examSession));
  }

  async update(id: number, dto: UpdateQuestionLogDto, actor: AuthUser) {
    const log = await this.logs.findOne({ where: { logId: id } });
    if (!log) {
      throw new NotFoundException(`No question log exists with Log ID ${id}.`);
    }
    return this.submit(actor.id, log.sessionId, log.externalQuestionId, dto.selectedAnswer);
  }

  async remove(id: number) {
    const log = await this.logs.findOne({ where: { logId: id } });
    if (!log) {
      throw new NotFoundException(`No question log exists with Log ID ${id}.`);
    }
    await this.logs.remove(log);
  }
}
