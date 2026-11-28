import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn, Unique } from 'typeorm';
import { ExamSession } from '../exam-sessions/exam-session.entity';

// Column names follow the Lab 4 data dictionary (Question Log table).
@Entity('question_logs')
@Unique('uq_question_logs_session_question', ['sessionId', 'externalQuestionId'])
export class QuestionLog {
  @PrimaryGeneratedColumn('increment', { name: 'LogID' })
  logId: number;

  @Column({ name: 'SessionID', type: 'int' })
  sessionId: number;

  @ManyToOne(() => ExamSession, (session) => session.questionLogs, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'SessionID' })
  examSession: ExamSession;

  @Column({ name: 'ExternalQuestionID', type: 'varchar', length: 50 })
  externalQuestionId: string;

  @Column({ name: 'SubjectCategory', type: 'varchar', length: 150, nullable: true })
  subjectCategory: string | null;

  @Column({ name: 'SelectedAnswer', type: 'text', nullable: true })
  selectedAnswer: string | null;

  /** Kept on the server; never sent to the exam taker while the session is Ongoing. */
  @Column({ name: 'CorrectAnswer', type: 'text' })
  correctAnswer: string;

  @Column({ name: 'IsCorrect', type: 'boolean', nullable: true })
  isCorrect: boolean | null;

  // The fields below are not in the Lab 4 dictionary; they store the question served to the applicant.
  @Column({ name: 'QuestionIndex', type: 'smallint' })
  questionIndex: number;

  @Column({ name: 'QuestionText', type: 'text' })
  questionText: string;

  @Column({ name: 'Difficulty', type: 'varchar', length: 10, nullable: true })
  difficulty: string | null;

  @Column({ name: 'Options', type: 'json' })
  options: string[];

  @Column({ name: 'AnsweredAt', type: 'datetime', precision: 3, nullable: true })
  answeredAt: Date | null;
}
