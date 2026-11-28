import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Query
} from '@nestjs/common';
import { AuthUser } from '../auth/auth-user.interface';
import { CurrentUser, Roles } from '../auth/decorators';
import { Role } from '../common/enums';
import { CreateExamSessionDto } from './dto/create-exam-session.dto';
import { ListExamSessionsQueryDto } from './dto/list-exam-sessions-query.dto';
import { ExamSessionsService } from './exam-sessions.service';

@Controller('exam-sessions')
export class ExamSessionsController {
  constructor(private readonly service: ExamSessionsService) {}

  @Post()
  @Roles(Role.Applicant)
  create(@CurrentUser() actor: AuthUser, @Body() dto: CreateExamSessionDto) {
    return this.service.create(actor.id, dto);
  }

  @Get()
  findAll(@CurrentUser() actor: AuthUser, @Query() query: ListExamSessionsQueryDto) {
    return this.service.findAll(actor, query);
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() actor: AuthUser) {
    return this.service.findOne(id, actor);
  }

  @Delete(':id')
  @Roles(Role.Admin)
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.remove(id);
  }
}
