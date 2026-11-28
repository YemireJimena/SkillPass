import { Transform } from 'class-transformer';
import { IsIn, IsInt, IsNotEmpty, IsNumber, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class CreateAcademicProgramDto {
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(10)
  programCode: string;

  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  programName: string;

  @IsNumber({ maxDecimalPlaces: 2 }, { message: 'cutoffScore must be a number with at most 2 decimals' })
  @Min(0)
  @Max(100)
  cutoffScore: number;

  @IsOptional()
  @IsInt()
  @Min(9, { message: 'questionBankCategory must be an Open Trivia DB category id (9-32)' })
  @Max(32, { message: 'questionBankCategory must be an Open Trivia DB category id (9-32)' })
  questionBankCategory?: number;

  @IsOptional()
  @IsIn(['easy', 'medium', 'hard'], { message: 'difficulty must be one of: easy, medium, hard (omit for mixed)' })
  difficulty?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(50)
  questionCount?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(600)
  timeLimitMinutes?: number;
}
