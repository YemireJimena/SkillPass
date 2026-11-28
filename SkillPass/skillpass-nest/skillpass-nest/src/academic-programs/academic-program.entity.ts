import {
  Column,
  CreateDateColumn,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn
} from 'typeorm';
import { Difficulty } from '../common/enums';
import { decimalTransformer } from '../common/transformers';
import { ExamSession } from '../exam-sessions/exam-session.entity';

@Entity('academic_programs')
export class AcademicProgram {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 30, unique: true })
  code: string;

  @Column({ type: 'varchar', length: 150, unique: true })
  name: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  /** Open Trivia DB category id (9-32). */
  @Column({ name: 'question_bank_category', type: 'int' })
  questionBankCategory: number;

  /** null = mixed difficulty */
  @Column({ type: 'enum', enum: Difficulty, nullable: true })
  difficulty: Difficulty | null;

  @Column({ name: 'question_count', type: 'smallint', default: 10 })
  questionCount: number;

  @Column({ name: 'time_limit_minutes', type: 'smallint', default: 30 })
  timeLimitMinutes: number;

  @Column({ name: 'passing_score', type: 'decimal', precision: 5, scale: 2, default: 60, transformer: decimalTransformer })
  passingScore: number;

  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive: boolean;

  @CreateDateColumn({ name: 'created_at', type: 'datetime', precision: 3 })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'datetime', precision: 3 })
  updatedAt: Date;

  @OneToMany(() => ExamSession, (session) => session.academicProgram)
  examSessions: ExamSession[];
}
