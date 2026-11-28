import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AcademicProgram } from '../academic-programs/academic-program.entity';
import { QuestionBankModule } from '../question-bank/question-bank.module';
import { QuestionLog } from '../question-logs/question-log.entity';
import { ExamSession } from './exam-session.entity';
import { ExamSessionsController } from './exam-sessions.controller';
import { ExamSessionsService } from './exam-sessions.service';

@Module({
  imports: [TypeOrmModule.forFeature([ExamSession, AcademicProgram, QuestionLog]), QuestionBankModule],
  controllers: [ExamSessionsController],
  providers: [ExamSessionsService]
})
export class ExamSessionsModule {}
