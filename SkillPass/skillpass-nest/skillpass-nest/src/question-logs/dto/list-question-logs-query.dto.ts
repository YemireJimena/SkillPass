import { Type } from 'class-transformer';
import { IsInt, IsOptional } from 'class-validator';

export class ListQuestionLogsQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  sessionId?: number;
}
