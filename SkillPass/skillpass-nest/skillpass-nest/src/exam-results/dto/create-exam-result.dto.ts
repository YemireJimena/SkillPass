import { Transform } from 'class-transformer';
import { IsInt, IsNotEmpty, IsOptional, IsString, MaxLength, Min } from 'class-validator';

/**
 * Lab 5 sends TotalScore / percentageScore / QualificationStatus from the client; here the server
 * calculates them from the recorded answers, so a score can never be forged.
 */
export class CreateExamResultDto {
  @IsInt({ message: 'sessionId must be an integer' })
  @Min(1)
  sessionId: number;

  /** Evaluators and administrators only. */
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  evaluatorRemarks?: string;
}
