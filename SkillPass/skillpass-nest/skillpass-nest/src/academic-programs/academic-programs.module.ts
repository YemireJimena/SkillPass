import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AcademicProgram } from './academic-program.entity';
import { AcademicProgramsController } from './academic-programs.controller';
import { AcademicProgramsService } from './academic-programs.service';

@Module({
  imports: [TypeOrmModule.forFeature([AcademicProgram])],
  controllers: [AcademicProgramsController],
  providers: [AcademicProgramsService]
})
export class AcademicProgramsModule {}
