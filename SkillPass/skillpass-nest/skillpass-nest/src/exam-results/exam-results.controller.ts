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
import { CreateExamResultDto } from './dto/create-exam-result.dto';
import { ListExamResultsQueryDto } from './dto/list-exam-results-query.dto';
import { UpdateExamResultDto } from './dto/update-exam-result.dto';
import { ExamResultsService } from './exam-results.service';

@Controller('exam-results')
export class ExamResultsController {
  constructor(private readonly service: ExamResultsService) {}

  @Post()
  create(@CurrentUser() actor: AuthUser, @Body() dto: CreateExamResultDto) {
    return this.service.create(actor, dto);
  }

  @Get()
  findAll(@CurrentUser() actor: AuthUser, @Query() query: ListExamResultsQueryDto) {
    return this.service.findAll(actor, query);
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() actor: AuthUser) {
    return this.service.findOne(id, actor);
  }

  @Patch(':id')
  @Roles(Role.Evaluator, Role.Admin)
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateExamResultDto, @CurrentUser() actor: AuthUser) {
    return this.service.update(id, dto, actor);
  }

  @Delete(':id')
  @Roles(Role.Admin)
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.remove(id);
  }
}
