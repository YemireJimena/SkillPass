import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_FILTER } from '@nestjs/core';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AcademicProgram } from './academic-programs/academic-program.entity';
import { AcademicProgramsModule } from './academic-programs/academic-programs.module';
import { AuthModule } from './auth/auth.module';
import { QueryFailedFilter } from './common/query-failed.filter';
import { ExamResultsModule } from './exam-results/exam-results.module';
import { ExamSessionsModule } from './exam-sessions/exam-sessions.module';
import { HealthController } from './health.controller';
import { QuestionLogsModule } from './question-logs/question-logs.module';
import { SeedService } from './seed.service';
import { User } from './users/user.entity';
import { UsersModule } from './users/users.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'mysql' as const,
        host: config.get<string>('DB_HOST', 'localhost'),
        port: Number(config.get('DB_PORT', 3306)),
        username: config.get<string>('DB_USER', 'root'),
        password: config.get<string>('DB_PASSWORD', ''),
        database: config.get<string>('DB_NAME', 'skillpass_db'),
        autoLoadEntities: true,
        synchronize: config.get<string>('DB_SYNCHRONIZE', 'true') === 'true',
        timezone: 'Z',
        charset: 'utf8mb4'
      })
    }),
    TypeOrmModule.forFeature([User, AcademicProgram]), // used by SeedService
    AuthModule,
    UsersModule,
    AcademicProgramsModule,
    ExamSessionsModule,
    QuestionLogsModule,
    ExamResultsModule
  ],
  controllers: [HealthController],
  providers: [SeedService, { provide: APP_FILTER, useClass: QueryFailedFilter }]
})
export class AppModule {}
