import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
  UpdateDateColumn
} from 'typeorm';
import { ExamSession } from '../exam-sessions/exam-session.entity';

@Entity('question_logs')
@Unique('uq_question_logs_session_index', ['examSessionId', 'questionIndex'])
export class QuestionLog {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'exam_session_id', type: 'varchar', length: 36 })
  examSessionId: string;

  @ManyToOne(() => ExamSession, (session) => session.questionLogs, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'exam_session_id' })
  examSession: ExamSession;

  @Column({ name: 'question_index', type: 'smallint' })
  questionIndex: number;

  @Column({ name: 'question_text', type: 'text' })
  questionText: string;

  @Column({ type: 'varchar', length: 150, nullable: true })
  category: string | null;

  @Column({ type: 'varchar', length: 10, nullable: true })
  difficulty: string | null;

  /** Never sent to the exam taker while the session is in progress. */
  @Column({ name: 'correct_answer', type: 'text' })
  correctAnswer: string;

  @Column({ type: 'json' })
  options: string[];

  @Column({ name: 'selected_answer', type: 'text', nullable: true })
  selectedAnswer: string | null;

  @Column({ name: 'is_correct', type: 'boolean', nullable: true })
  isCorrect: boolean | null;

  @Column({ name: 'answered_at', type: 'datetime', precision: 3, nullable: true })
  answeredAt: Date | null;

  @CreateDateColumn({ name: 'created_at', type: 'datetime', precision: 3 })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'datetime', precision: 3 })
  updatedAt: Date;
}
