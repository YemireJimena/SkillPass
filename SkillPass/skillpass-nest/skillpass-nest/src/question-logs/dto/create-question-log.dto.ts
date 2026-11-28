import { IsInt, IsNotEmpty, IsString, IsUUID, Max, MaxLength, Min } from 'class-validator';

export class CreateQuestionLogDto {
  @IsUUID(undefined, { message: 'examSessionId must be a valid UUID' })
  examSessionId: string;

  @IsInt({ message: 'questionIndex must be an integer' })
  @Min(0)
  @Max(99)
  questionIndex: number;

  @IsString()
  @IsNotEmpty()
  @MaxLength(1000)
  selectedAnswer: string;
}
