import { Column, Entity, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { decimalTransformer } from '../common/transformers';
import { ExamSession } from '../exam-sessions/exam-session.entity';

// Column names follow the Lab 4 data dictionary (Academic Program table).
@Entity('academic_programs')
export class AcademicProgram {
  @PrimaryGeneratedColumn('increment', { name: 'ProgramID' })
  programId: number;

  @Column({ name: 'ProgramCode', type: 'varchar', length: 10, unique: true })
  programCode: string;

  @Column({ name: 'ProgramName', type: 'varchar', length: 100, unique: true })
  programName: string;

  @Column({ name: 'CutOffScore', type: 'decimal', precision: 5, scale: 2, transformer: decimalTransformer })
  cutoffScore: number;

  // The fields below are not in the Lab 4 dictionary; they tell the app which questions to fetch
  // for the program. They have defaults, so the Lab 5 request body (code, name, cutoff) is enough.
  /** Open Trivia DB category id (9-32). */
  @Column({ name: 'QuestionBankCategory', type: 'int', default: 9 })
  questionBankCategory: number;

  /** easy | medium | hard; null = mixed difficulty */
  @Column({ name: 'Difficulty', type: 'varchar', length: 10, nullable: true })
  difficulty: string | null;

  @Column({ name: 'QuestionCount', type: 'smallint', default: 10 })
  questionCount: number;

  /** Time limit applied to OFFICIAL sessions. */
  @Column({ name: 'TimeLimitMinutes', type: 'smallint', default: 30 })
  timeLimitMinutes: number;

  @OneToMany(() => ExamSession, (session) => session.targetProgram)
  examSessions: ExamSession[];
}
