import { IsEnum, IsUUID } from 'class-validator';
import { ExamMode } from '../../common/enums';

export class CreateExamSessionDto {
  @IsUUID(undefined, { message: 'academicProgramId must be a valid UUID' })
  academicProgramId: string;

  @IsEnum(ExamMode, { message: `mode must be one of: ${Object.values(ExamMode).join(', ')}` })
  mode: ExamMode;
}
