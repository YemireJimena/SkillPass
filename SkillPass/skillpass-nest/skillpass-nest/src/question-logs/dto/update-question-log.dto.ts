import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class UpdateQuestionLogDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(1000)
  selectedAnswer: string;
}
