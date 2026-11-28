import { IsEnum, IsInt, IsOptional, Min } from 'class-validator';
import { ExamMode } from '../../common/enums';

export class CreateExamSessionDto {
  /** Optional (Lab 5 sends it). If present it must be your own id; the session always belongs to the logged-in user. */
  @IsOptional()
  @IsInt()
  userId?: number;

  @IsInt({ message: 'targetProgramId must be an integer' })
  @Min(1)
  targetProgramId: number;

  @IsEnum(ExamMode, { message: `examMode must be either 'Practice' or 'Official'.` })
  examMode: ExamMode;
}
