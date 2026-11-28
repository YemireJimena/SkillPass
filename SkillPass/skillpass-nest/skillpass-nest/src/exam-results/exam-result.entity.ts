import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn
} from 'typeorm';
import { QualificationStatus } from '../common/enums';
import { decimalTransformer } from '../common/transformers';
import { ExamSession } from '../exam-sessions/exam-session.entity';
import { User } from '../users/user.entity';

@Entity('exam_results')
export class ExamResult {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'exam_session_id', type: 'varchar', length: 36 })
  examSessionId: string;

  @OneToOne(() => ExamSession, (session) => session.result, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'exam_session_id' })
  examSession: ExamSession;

  @Column({ name: 'user_id', type: 'varchar', length: 36 })
  userId: string;

  @ManyToOne(() => User, (user) => user.examResults, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({ name: 'total_questions', type: 'smallint' })
  totalQuestions: number;

  @Column({ name: 'answered_questions', type: 'smallint' })
  answeredQuestions: number;

  @Column({ name: 'correct_answers', type: 'smallint' })
  correctAnswers: number;

  @Column({ name: 'score_percentage', type: 'decimal', precision: 5, scale: 2, transformer: decimalTransformer })
  scorePercentage: number;

  @Column({ name: 'passing_score', type: 'decimal', precision: 5, scale: 2, transformer: decimalTransformer })
  passingScore: number;

  @Column({ name: 'qualification_status', type: 'enum', enum: QualificationStatus })
  qualificationStatus: QualificationStatus;

  @Column({ name: 'evaluator_id', type: 'varchar', length: 36, nullable: true })
  evaluatorId: string | null;

  @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'evaluator_id' })
  evaluator: User | null;

  @Column({ name: 'evaluator_remarks', type: 'text', nullable: true })
  evaluatorRemarks: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'datetime', precision: 3 })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'datetime', precision: 3 })
  updatedAt: Date;
}
