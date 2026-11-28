import { IsOptional, IsUUID } from 'class-validator';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';

export class ListQuestionLogsQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsUUID()
  examSessionId?: string;
}
