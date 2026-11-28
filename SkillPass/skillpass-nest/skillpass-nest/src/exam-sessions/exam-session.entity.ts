import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  OneToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn
} from 'typeorm';
import { AcademicProgram } from '../academic-programs/academic-program.entity';
import { ExamMode, SessionStatus } from '../common/enums';
import { ExamResult } from '../exam-results/exam-result.entity';
import { QuestionLog } from '../question-logs/question-log.entity';
import { User } from '../users/user.entity';

@Entity('exam_sessions')
export class ExamSession {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'user_id', type: 'varchar', length: 36 })
  userId: string;

  @ManyToOne(() => User, (user) => user.examSessions, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({ name: 'academic_program_id', type: 'varchar', length: 36 })
  academicProgramId: string;

  @ManyToOne(() => AcademicProgram, (program) => program.examSessions, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'academic_program_id' })
  academicProgram: AcademicProgram;

  @Column({ type: 'enum', enum: ExamMode })
  mode: ExamMode;

  @Column({ type: 'enum', enum: SessionStatus, default: SessionStatus.InProgress })
  status: SessionStatus;

  @Column({ name: 'total_questions', type: 'smallint' })
  totalQuestions: number;

  @Column({ name: 'started_at', type: 'datetime', precision: 3 })
  startedAt: Date;

  @Column({ name: 'expires_at', type: 'datetime', precision: 3 })
  expiresAt: Date;

  @Column({ name: 'completed_at', type: 'datetime', precision: 3, nullable: true })
  completedAt: Date | null;

  /**
   * MySQL has no partial unique indexes. This holds "userId:programId" only while an OFFICIAL session
   * is in progress (NULL otherwise), so its UNIQUE constraint allows one open official session per
   * user per program.
   */
  @Column({ name: 'open_official_key', type: 'varchar', length: 80, nullable: true, unique: true })
  openOfficialKey: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'datetime', precision: 3 })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'datetime', precision: 3 })
  updatedAt: Date;

  @OneToMany(() => QuestionLog, (log) => log.examSession)
  questionLogs: QuestionLog[];

  @OneToOne(() => ExamResult, (result) => result.examSession)
  result: ExamResult;
}
