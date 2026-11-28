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
import { isReviewer, toPage } from '../common/helpers';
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
      id: log.id,
      examSessionId: log.examSessionId,
      questionIndex: log.questionIndex,
      questionText: log.questionText,
      category: log.category,
      difficulty: log.difficulty,
      options: log.options,
      selectedAnswer: log.selectedAnswer,
      answeredAt: log.answeredAt
    };
    return reveal ? { ...base, isCorrect: log.isCorrect, correctAnswer: log.correctAnswer } : base;
  }

  private canReveal(actor: AuthUser, session: ExamSession) {
    return isReviewer(actor.role) || session.status === SessionStatus.Completed;
  }

  /** Records (or, in practice mode, changes) the answer to one question of a session. */
  private submit(userId: string, examSessionId: string, questionIndex: number, selectedAnswer: string) {
    return this.dataSource.transaction(async (manager) => {
      // The row lock serializes answers against result finalization for the same session.
      const session = await manager.findOne(ExamSession, {
        where: { id: examSessionId },
        lock: { mode: 'pessimistic_write' }
      });
      if (!session) {
        throw new NotFoundException(`Exam session ${examSessionId} not found`);
      }
      if (session.userId !== userId) {
        throw new ForbiddenException('Answers can only be recorded by the session owner');
      }
      if (session.status === SessionStatus.Completed) {
        throw new ConflictException('Exam session is already completed; no further answers can be recorded');
      }
      if (Date.now() > new Date(session.expiresAt).getTime()) {
        throw new ConflictException(
          'Exam session has expired; submit it via POST /api/v1/exam-results'
        );
      }

      const log = await manager.findOne(QuestionLog, {
        where: { examSessionId, questionIndex },
        lock: { mode: 'pessimistic_write' }
      });
      if (!log) {
        throw new NotFoundException(`questionIndex ${questionIndex} is outside the range of this session`);
      }
      if (log.selectedAnswer !== null && session.mode === ExamMode.Official) {
        throw new ConflictException('This question was already answered; answers cannot be changed in official sessions');
      }
      if (!log.options.includes(selectedAnswer)) {
        throw new BadRequestException('selectedAnswer must exactly match one of the options provided for this question');
      }

      log.selectedAnswer = selectedAnswer;
      log.isCorrect = selectedAnswer === log.correctAnswer;
      log.answeredAt = new Date();
      await manager.save(log);

      const response: Record<string, unknown> = {
        id: log.id,
        examSessionId: log.examSessionId,
        questionIndex: log.questionIndex,
        selectedAnswer: log.selectedAnswer,
        answeredAt: log.answeredAt
      };
      // Immediate feedback is a practice-mode feature only.
      if (session.mode === ExamMode.Practice) {
        response.isCorrect = log.isCorrect;
        response.correctAnswer = log.correctAnswer;
      }
      return response;
    });
  }

  create(actor: AuthUser, dto: CreateQuestionLogDto) {
    return this.submit(actor.id, dto.examSessionId, dto.questionIndex, dto.selectedAnswer);
  }

  async findAll(actor: AuthUser, query: ListQuestionLogsQueryDto) {
    const qb = this.logs
      .createQueryBuilder('log')
      .innerJoinAndSelect('log.examSession', 'session')
      .orderBy('session.createdAt', 'DESC')
      .addOrderBy('log.questionIndex', 'ASC')
      .skip((query.page - 1) * query.limit)
      .take(query.limit);

    if (!isReviewer(actor.role)) {
      qb.where('session.userId = :userId', { userId: actor.id });
    }
    if (query.examSessionId) {
      qb.andWhere('log.examSessionId = :examSessionId', { examSessionId: query.examSessionId });
    }

    const [items, total] = await qb.getManyAndCount();
    return toPage(
      items.map((log) => this.present(log, this.canReveal(actor, log.examSession))),
      total,
      query.page,
      query.limit
    );
  }

  async findOne(id: string, actor: AuthUser) {
    const log = await this.logs.findOne({ where: { id }, relations: { examSession: true } });
    if (!log) {
      throw new NotFoundException(`Question log ${id} not found`);
    }
    if (!isReviewer(actor.role) && log.examSession.userId !== actor.id) {
      throw new ForbiddenException('You do not have access to this question log');
    }
    return this.present(log, this.canReveal(actor, log.examSession));
  }

  async update(id: string, dto: UpdateQuestionLogDto, actor: AuthUser) {
    const log = await this.logs.findOne({ where: { id } });
    if (!log) {
      throw new NotFoundException(`Question log ${id} not found`);
    }
    return this.submit(actor.id, log.examSessionId, log.questionIndex, dto.selectedAnswer);
  }

  async remove(id: string) {
    const log = await this.logs.findOne({ where: { id } });
    if (!log) {
      throw new NotFoundException(`Question log ${id} not found`);
    }
    await this.logs.remove(log);
  }
}
