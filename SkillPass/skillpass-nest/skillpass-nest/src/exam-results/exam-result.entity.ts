import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, OneToOne, PrimaryGeneratedColumn } from 'typeorm';
import { QualificationStatus } from '../common/enums';
import { decimalTransformer } from '../common/transformers';
import { ExamSession } from '../exam-sessions/exam-session.entity';
import { User } from '../users/user.entity';

// Column names follow the Lab 4 data dictionary (Exam Result table).
@Entity('exam_results')
export class ExamResult {
  @PrimaryGeneratedColumn('increment', { name: 'ResultID' })
  resultId: number;

  // One result per session (UNIQUE) - the example used in Lab 4, question 5.
  @Column({ name: 'SessionID', type: 'int' })
  sessionId: number;

  @OneToOne(() => ExamSession, (session) => session.result, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'SessionID' })
  examSession: ExamSession;

  /** Number of correct answers. */
  @Column({ name: 'TotalScore', type: 'int' })
  totalScore: number;

  @Column({ name: 'PercentageScore', type: 'decimal', precision: 5, scale: 2, transformer: decimalTransformer })
  percentageScore: number;

  /** Qualified | NotQualified | PracticeOnly */
  @Column({ name: 'QualificationStatus', type: 'varchar', length: 15 })
  qualificationStatus: QualificationStatus;

  @CreateDateColumn({ name: 'DateEvaluated', type: 'timestamp', precision: 3 })
  dateEvaluated: Date;

  // The fields below are not in the Lab 4 dictionary.
  @Column({ name: 'TotalQuestions', type: 'smallint' })
  totalQuestions: number;

  @Column({ name: 'AnsweredQuestions', type: 'smallint' })
  answeredQuestions: number;

  /** The program's cutoff at the time of evaluation (snapshot, so later edits do not rewrite history). */
  @Column({ name: 'PassingScore', type: 'decimal', precision: 5, scale: 2, transformer: decimalTransformer })
  passingScore: number;

  /** HMAC-SHA256 credential code for Official results; used by GET /verify/:hash. */
  @Column({ name: 'VerificationHash', type: 'varchar', length: 64, nullable: true, unique: true })
  verificationHash: string | null;

  @Column({ name: 'EvaluatorID', type: 'int', nullable: true })
  evaluatorId: number | null;

  @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'EvaluatorID' })
  evaluator: User | null;

  @Column({ name: 'EvaluatorRemarks', type: 'text', nullable: true })
  evaluatorRemarks: string | null;
}
