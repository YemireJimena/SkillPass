import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ExamSession } from '../exam-sessions/exam-session.entity';
import { QuestionLog } from './question-log.entity';
import { QuestionLogsController } from './question-logs.controller';
import { QuestionLogsService } from './question-logs.service';

@Module({
  imports: [TypeOrmModule.forFeature([QuestionLog, ExamSession])],
  controllers: [QuestionLogsController],
  providers: [QuestionLogsService]
})
export class QuestionLogsModule {}
