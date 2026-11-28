import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { QuestionLog } from '../question-logs/question-log.entity';
import { ExamResult } from './exam-result.entity';
import { ExamResultsController, VerificationController } from './exam-results.controller';
import { ExamResultsService } from './exam-results.service';

@Module({
  imports: [TypeOrmModule.forFeature([ExamResult, QuestionLog])],
  controllers: [ExamResultsController, VerificationController],
  providers: [ExamResultsService]
})
export class ExamResultsModule {}
