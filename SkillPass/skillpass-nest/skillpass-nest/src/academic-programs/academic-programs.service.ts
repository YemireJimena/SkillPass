import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsWhere, Repository } from 'typeorm';
import { AuthUser } from '../auth/auth-user.interface';
import { Role } from '../common/enums';
import { PaginationQueryDto } from '../common/dto/pagination-query.dto';
import { toPage } from '../common/helpers';
import { AcademicProgram } from './academic-program.entity';
import { CreateAcademicProgramDto } from './dto/create-academic-program.dto';
import { UpdateAcademicProgramDto } from './dto/update-academic-program.dto';

@Injectable()
export class AcademicProgramsService {
  constructor(@InjectRepository(AcademicProgram) private readonly programs: Repository<AcademicProgram>) {}

  private async assertUnique(code?: string, name?: string, exceptId?: string) {
    if (code) {
      const found = await this.programs.findOne({ where: { code } });
      if (found && found.id !== exceptId) {
        throw new ConflictException(`An academic program with code "${code}" already exists`);
      }
    }
    if (name) {
      const found = await this.programs.findOne({ where: { name } });
      if (found && found.id !== exceptId) {
        throw new ConflictException(`An academic program named "${name}" already exists`);
      }
    }
  }

  async create(dto: CreateAcademicProgramDto) {
    await this.assertUnique(dto.code, dto.name);
    return this.programs.save(this.programs.create(dto));
  }

  async findAll(actor: AuthUser, query: PaginationQueryDto) {
    // Only administrators can see inactive programs.
    const where: FindOptionsWhere<AcademicProgram> = actor.role === Role.Admin ? {} : { isActive: true };
    const [items, total] = await this.programs.findAndCount({
      where,
      order: { name: 'ASC' },
      skip: (query.page - 1) * query.limit,
      take: query.limit
    });
    return toPage(items, total, query.page, query.limit);
  }

  async findOne(id: string, actor: AuthUser) {
    const program = await this.programs.findOne({ where: { id } });
    if (!program || (!program.isActive && actor.role !== Role.Admin)) {
      throw new NotFoundException(`Academic program ${id} not found`);
    }
    return program;
  }

  async update(id: string, dto: UpdateAcademicProgramDto) {
    const program = await this.programs.findOne({ where: { id } });
    if (!program) {
      throw new NotFoundException(`Academic program ${id} not found`);
    }
    await this.assertUnique(dto.code, dto.name, id);
    Object.assign(program, dto);
    return this.programs.save(program);
  }

  async remove(id: string) {
    const program = await this.programs.findOne({ where: { id } });
    if (!program) {
      throw new NotFoundException(`Academic program ${id} not found`);
    }
    // If exams already use it, the DB refuses and QueryFailedFilter returns a 409 (deactivate it instead).
    await this.programs.remove(program);
  }
}
