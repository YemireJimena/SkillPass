import { IsEnum, IsOptional } from 'class-validator';
import { ExamMode, SessionStatus } from '../../common/enums';

export class ListExamSessionsQueryDto {
  @IsOptional()
  @IsEnum(SessionStatus)
  sessionStatus?: SessionStatus;

  @IsOptional()
  @IsEnum(ExamMode)
  examMode?: ExamMode;
}
