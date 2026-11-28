import { Column, Entity, JoinColumn, ManyToOne, OneToMany, OneToOne, PrimaryGeneratedColumn } from 'typeorm';
import { AcademicProgram } from '../academic-programs/academic-program.entity';
import { ExamMode, SessionStatus } from '../common/enums';
import { ExamResult } from '../exam-results/exam-result.entity';
import { QuestionLog } from '../question-logs/question-log.entity';
import { User } from '../users/user.entity';

// Column names follow the Lab 4 data dictionary (Exam Session table).
@Entity('exam_sessions')
export class ExamSession {
  @PrimaryGeneratedColumn('increment', { name: 'SessionID' })
  sessionId: number;

  @Column({ name: 'UserID', type: 'int' })
  userId: number;

  @ManyToOne(() => User, (user) => user.examSessions, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'UserID' })
  user: User;

  @Column({ name: 'TargetProgramID', type: 'int' })
  targetProgramId: number;

  @ManyToOne(() => AcademicProgram, (program) => program.examSessions, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'TargetProgramID' })
  targetProgram: AcademicProgram;

  /** Practice | Official */
  @Column({ name: 'ExamMode', type: 'varchar', length: 15 })
  examMode: ExamMode;

  @Column({ name: 'StartTime', type: 'datetime', precision: 3 })
  startTime: Date;

  @Column({ name: 'EndTime', type: 'datetime', precision: 3, nullable: true })
  endTime: Date | null;

  /** Ongoing | Completed */
  @Column({ name: 'SessionStatus', type: 'varchar', length: 15, default: SessionStatus.Ongoing })
  sessionStatus: SessionStatus;

  /** Timer deadline. Only OFFICIAL sessions are timed; practice sessions are un-timed (null). */
  @Column({ name: 'ExpiresAt', type: 'datetime', precision: 3, nullable: true })
  expiresAt: Date | null;

  /**
   * MySQL has no partial unique indexes. This holds "userId:programId" only while an OFFICIAL session
   * is Ongoing (NULL otherwise), so its UNIQUE constraint allows one open official session per user per program.
   */
  @Column({ name: 'OpenOfficialKey', type: 'varchar', length: 80, nullable: true, unique: true })
  openOfficialKey: string | null;

  @OneToMany(() => QuestionLog, (log) => log.examSession)
  questionLogs: QuestionLog[];

  @OneToOne(() => ExamResult, (result) => result.examSession)
  result: ExamResult;
}
