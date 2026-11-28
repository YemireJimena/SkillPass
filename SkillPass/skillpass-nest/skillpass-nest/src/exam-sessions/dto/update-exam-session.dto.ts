import { IsDateString, IsIn, IsOptional } from 'class-validator';
import { SessionStatus } from '../../common/enums';

export class UpdateExamSessionDto {
  @IsIn([SessionStatus.Completed], { message: `sessionStatus must be 'Completed'.` })
  sessionStatus: SessionStatus;

  /** Accepted for compatibility with Lab 5 but ignored: EndTime is always set by the server. */
  @IsOptional()
  @IsDateString()
  endTime?: string;
}
