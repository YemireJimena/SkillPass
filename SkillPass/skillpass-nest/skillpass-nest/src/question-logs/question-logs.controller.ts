import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query
} from '@nestjs/common';
import { AuthUser } from '../auth/auth-user.interface';
import { CurrentUser, Roles } from '../auth/decorators';
import { Role } from '../common/enums';
import { CreateQuestionLogDto } from './dto/create-question-log.dto';
import { ListQuestionLogsQueryDto } from './dto/list-question-logs-query.dto';
import { UpdateQuestionLogDto } from './dto/update-question-log.dto';
import { QuestionLogsService } from './question-logs.service';

@Controller('question-logs')
export class QuestionLogsController {
  constructor(private readonly service: QuestionLogsService) {}

  @Post()
  @Roles(Role.Applicant)
  create(@CurrentUser() actor: AuthUser, @Body() dto: CreateQuestionLogDto) {
    return this.service.create(actor, dto);
  }

  @Get()
  findAll(@CurrentUser() actor: AuthUser, @Query() query: ListQuestionLogsQueryDto) {
    return this.service.findAll(actor, query);
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() actor: AuthUser) {
    return this.service.findOne(id, actor);
  }

  @Patch(':id')
  @Roles(Role.Applicant)
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateQuestionLogDto, @CurrentUser() actor: AuthUser) {
    return this.service.update(id, dto, actor);
  }

  @Delete(':id')
  @Roles(Role.Admin)
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.remove(id);
  }
}
