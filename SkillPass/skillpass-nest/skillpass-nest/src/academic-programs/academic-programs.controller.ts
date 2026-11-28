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
  Put
} from '@nestjs/common';
import { Public, Roles } from '../auth/decorators';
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

  @Public()
  @Get()
  findAll() {
    return this.service.findAll();
  }

  @Public()
  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.service.findOne(id);
  }

  @Put(':id')
  @Roles(Role.Admin)
  replace(@Param('id', ParseIntPipe) id: number, @Body() dto: CreateAcademicProgramDto) {
    return this.service.replace(id, dto);
  }

  @Patch(':id')
  @Roles(Role.Admin)
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateAcademicProgramDto) {
    return this.service.update(id, dto);
  }

  @Delete(':id')
  @Roles(Role.Admin)
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.service.remove(id);
  }
}
