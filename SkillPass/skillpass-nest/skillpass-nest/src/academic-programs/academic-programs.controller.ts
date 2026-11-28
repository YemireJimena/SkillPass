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
import { PaginationQueryDto } from '../common/dto/pagination-query.dto';
import { Role } from '../common/enums';
import { AcademicProgramsService } from './academic-programs.service';
import { CreateAcademicProgramDto } from './dto/create-academic-program.dto';
import { UpdateAcademicProgramDto } from './dto/update-academic-program.dto';

@Controller('academic-programs')
export class AcademicProgramsController {
  constructor(private readonly service: AcademicProgramsService) {}

  @Post()
  @Roles(Role.Admin)
  create(@Body() dto: CreateAcademicProgramDto) {
    return this.service.create(dto);
  }

  @Get()
  findAll(@CurrentUser() actor: AuthUser, @Query() query: PaginationQueryDto) {
    return this.service.findAll(actor, query);
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() actor: AuthUser) {
    return this.service.findOne(id, actor);
  }

  @Patch(':id')
  @Roles(Role.Admin)
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateAcademicProgramDto) {
    return this.service.update(id, dto);
  }

  @Delete(':id')
  @Roles(Role.Admin)
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.remove(id);
  }
}
