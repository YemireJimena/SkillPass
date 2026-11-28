import { PartialType } from '@nestjs/mapped-types';
import { CreateAcademicProgramDto } from './create-academic-program.dto';

/** PATCH: any subset of the fields. (PUT uses CreateAcademicProgramDto and replaces everything.) */
export class UpdateAcademicProgramDto extends PartialType(CreateAcademicProgramDto) {}
