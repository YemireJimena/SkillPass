import { Transform } from 'class-transformer';
import { IsNotEmpty, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';

export class CreateExamResultDto {
  @IsUUID(undefined, { message: 'examSessionId must be a valid UUID' })
  examSessionId: string;

  /** Evaluators and administrators only. */
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  evaluatorRemarks?: string;
}
