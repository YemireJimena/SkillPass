import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query
} from '@nestjs/common';
import { AuthUser } from '../auth/auth-user.interface';
import { CurrentUser, Public, Roles } from '../auth/decorators';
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
  @Roles(Role.Evaluator, Role.Admin)
  findAll(@Query() query: ListExamResultsQueryDto) {
    return this.service.findAll(query);
  }

  // Must be declared before ':id' so "mine" is not parsed as an id.
  @Get('mine')
  findMine(@CurrentUser() actor: AuthUser) {
    return this.service.findMine(actor);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number, @CurrentUser() actor: AuthUser) {
    return this.service.findOne(id, actor);
  }

  @Patch(':id')
  @Roles(Role.Evaluator, Role.Admin)
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateExamResultDto, @CurrentUser() actor: AuthUser) {
    return this.service.update(id, dto, actor);
  }

  @Delete(':id')
  @Roles(Role.Admin)
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.service.remove(id);
  }
}

/** Public endpoint for third-party credential verification. */
@Controller('verify')
export class VerificationController {
  constructor(private readonly service: ExamResultsService) {}

  @Public()
  @Get(':hash')
  verify(@Param('hash') hash: string) {
    return this.service.verify(hash);
  }
}
