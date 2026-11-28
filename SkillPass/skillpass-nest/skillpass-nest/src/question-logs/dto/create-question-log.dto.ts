import { IsInt, IsNotEmpty, IsString, MaxLength, Min } from 'class-validator';

/**
 * Lab 5 sends CorrectAnswer / isCorrect from the client; here the server already knows them
 * (it generated the questions), so a client can never fake a correct answer.
 */
export class CreateQuestionLogDto {
  @IsInt({ message: 'sessionId must be an integer' })
  @Min(1)
  sessionId: number;

  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  externalQuestionId: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(1000)
  selectedAnswer: string;
}
