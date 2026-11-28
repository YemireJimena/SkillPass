import { ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, FindOptionsWhere, Repository } from 'typeorm';
import { AcademicProgram } from '../academic-programs/academic-program.entity';
import { AuthUser } from '../auth/auth-user.interface';
import { ExamMode, SessionStatus } from '../common/enums';
import { isDuplicateEntry, isReviewer, toPage } from '../common/helpers';
import { QuestionBankService } from '../question-bank/question-bank.service';
import { QuestionLog } from '../question-logs/question-log.entity';
import { CreateExamSessionDto } from './dto/create-exam-session.dto';
import { ListExamSessionsQueryDto } from './dto/list-exam-sessions-query.dto';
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

  /** Correct answers are only included when `reveal` is true (never for an in-progress exam taker). */
  private present(session: ExamSession, program: AcademicProgram, logs: QuestionLog[], reveal: boolean) {
    return {
      id: session.id,
      userId: session.userId,
      mode: session.mode,
      status: session.status,
      totalQuestions: session.totalQuestions,
      startedAt: session.startedAt,
      expiresAt: session.expiresAt,
      completedAt: session.completedAt,
      academicProgram: {
        id: program.id,
        code: program.code,
        name: program.name,
        timeLimitMinutes: program.timeLimitMinutes,
        passingScore: program.passingScore
      },
      questions: [...logs]
        .sort((a, b) => a.questionIndex - b.questionIndex)
        .map((log) => ({
          questionLogId: log.id,
          questionIndex: log.questionIndex,
          questionText: log.questionText,
          category: log.category,
          difficulty: log.difficulty,
          options: log.options,
          selectedAnswer: log.selectedAnswer,
          ...(reveal ? { isCorrect: log.isCorrect, correctAnswer: log.correctAnswer } : {})
        }))
    };
  }

  async create(userId: string, dto: CreateExamSessionDto) {
    const program = await this.programs.findOne({ where: { id: dto.academicProgramId, isActive: true } });
    if (!program) {
      throw new NotFoundException('Academic program not found or inactive');
    }

    if (dto.mode === ExamMode.Official) {
      const open = await this.sessions.findOne({
        where: { userId, academicProgramId: program.id, mode: ExamMode.Official, status: SessionStatus.InProgress }
      });
      if (open) {
        throw new ConflictException(
          `An official session for this program is already in progress (session ${open.id}). ` +
            'Finalize it via POST /api/v1/exam-results before starting a new one'
        );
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
        const startedAt = new Date();
        const createdSession = await manager.save(
          manager.create(ExamSession, {
            userId,
            academicProgramId: program.id,
            mode: dto.mode,
            status: SessionStatus.InProgress,
            totalQuestions: questions.length,
            startedAt,
            expiresAt: new Date(startedAt.getTime() + program.timeLimitMinutes * 60 * 1000),
            openOfficialKey: dto.mode === ExamMode.Official ? `${userId}:${program.id}` : null
          })
        );
        const createdLogs = await manager.save(
          questions.map((question, index) =>
            manager.create(QuestionLog, {
              examSessionId: createdSession.id,
              questionIndex: index,
              questionText: question.questionText,
              category: question.category,
              difficulty: question.difficulty,
              correctAnswer: question.correctAnswer,
              options: question.options
            })
          )
        );
        return { session: createdSession, logs: createdLogs };
      });
      return this.present(session, program, logs, false);
    } catch (error) {
      if (isDuplicateEntry(error) && dto.mode === ExamMode.Official) {
        throw new ConflictException('An official session for this program is already in progress');
      }
      throw error;
    }
  }

  async findAll(actor: AuthUser, query: ListExamSessionsQueryDto) {
    const where: FindOptionsWhere<ExamSession> = {};
    if (!isReviewer(actor.role)) where.userId = actor.id;
    if (query.status) where.status = query.status;
    if (query.mode) where.mode = query.mode;

    const [items, total] = await this.sessions.findAndCount({
      where,
      order: { createdAt: 'DESC' },
      skip: (query.page - 1) * query.limit,
      take: query.limit
    });
    return toPage(items, total, query.page, query.limit);
  }

  async findOne(id: string, actor: AuthUser) {
    const session = await this.sessions.findOne({ where: { id } });
    if (!session) {
      throw new NotFoundException(`Exam session ${id} not found`);
    }
    const reviewer = isReviewer(actor.role);
    if (!reviewer && session.userId !== actor.id) {
      throw new ForbiddenException('You do not have access to this exam session');
    }
    const program = await this.programs.findOne({ where: { id: session.academicProgramId } });
    const logs = await this.logs.find({ where: { examSessionId: id }, order: { questionIndex: 'ASC' } });
    // Answers are revealed to reviewers, and to the owner once the session is completed.
    return this.present(session, program, logs, reviewer || session.status === SessionStatus.Completed);
  }

  async remove(id: string) {
    const session = await this.sessions.findOne({ where: { id } });
    if (!session) {
      throw new NotFoundException(`Exam session ${id} not found`);
    }
    await this.sessions.remove(session); // question logs and the result are deleted by cascade
  }
}
