import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional } from 'class-validator';
import { QualificationStatus } from '../../common/enums';

export class ListExamResultsQueryDto {
  /** Filter by qualification: Qualified | NotQualified | PracticeOnly */
  @IsOptional()
  @IsEnum(QualificationStatus, { message: 'status must be one of: Qualified, NotQualified, PracticeOnly' })
  status?: QualificationStatus;

  /** Look up one applicant by their User ID. */
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  userId?: number;
}
