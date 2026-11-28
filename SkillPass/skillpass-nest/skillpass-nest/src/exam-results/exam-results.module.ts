import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ExamResult } from './exam-result.entity';
import { ExamResultsController } from './exam-results.controller';
import { ExamResultsService } from './exam-results.service';

@Module({
  imports: [TypeOrmModule.forFeature([ExamResult])],
  controllers: [ExamResultsController],
  providers: [ExamResultsService]
})
export class ExamResultsModule {}
