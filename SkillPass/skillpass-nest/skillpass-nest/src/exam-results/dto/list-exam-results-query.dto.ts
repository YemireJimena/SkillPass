import { IsEnum, IsOptional } from 'class-validator';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { QualificationStatus } from '../../common/enums';

export class ListExamResultsQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsEnum(QualificationStatus)
  qualificationStatus?: QualificationStatus;
}
