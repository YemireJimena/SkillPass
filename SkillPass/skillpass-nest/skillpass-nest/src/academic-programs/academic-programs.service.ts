import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AcademicProgram } from './academic-program.entity';
import { CreateAcademicProgramDto } from './dto/create-academic-program.dto';
import { UpdateAcademicProgramDto } from './dto/update-academic-program.dto';

@Injectable()
export class AcademicProgramsService {
  constructor(@InjectRepository(AcademicProgram) private readonly programs: Repository<AcademicProgram>) {}

  private async assertUnique(programCode?: string, programName?: string, exceptId?: number) {
    if (programCode) {
      const found = await this.programs.findOne({ where: { programCode } });
      if (found && found.programId !== exceptId) {
        throw new ConflictException(`An academic program with code '${programCode}' already exists.`);
      }
    }
    if (programName) {
      const found = await this.programs.findOne({ where: { programName } });
      if (found && found.programId !== exceptId) {
        throw new ConflictException(`An academic program named '${programName}' already exists.`);
      }
    }
  }

  private async getOrFail(id: number) {
    const program = await this.programs.findOne({ where: { programId: id } });
    if (!program) {
      throw new NotFoundException(`No academic program exists with Program ID ${id}.`);
    }
    return program;
  }

  async create(dto: CreateAcademicProgramDto) {
    await this.assertUnique(dto.programCode, dto.programName);
    return this.programs.save(this.programs.create(dto));
  }

  findAll() {
    return this.programs.find({ order: { programName: 'ASC' } });
  }

  findOne(id: number) {
    return this.getOrFail(id);
  }

  /** PUT: completely replaces the record. Optional fields that are omitted go back to their defaults. */
  async replace(id: number, dto: CreateAcademicProgramDto) {
    const program = await this.getOrFail(id);
    await this.assertUnique(dto.programCode, dto.programName, id);
    program.programCode = dto.programCode;
    program.programName = dto.programName;
    program.cutoffScore = dto.cutoffScore;
    program.questionBankCategory = dto.questionBankCategory ?? 9;
    program.difficulty = dto.difficulty ?? null;
    program.questionCount = dto.questionCount ?? 10;
    program.timeLimitMinutes = dto.timeLimitMinutes ?? 30;
    return this.programs.save(program);
  }

  /** PATCH: updates only the supplied fields. */
  async update(id: number, dto: UpdateAcademicProgramDto) {
    const program = await this.getOrFail(id);
    await this.assertUnique(dto.programCode, dto.programName, id);
    Object.assign(program, dto);
    return this.programs.save(program);
  }

  async remove(id: number) {
    const program = await this.getOrFail(id);
    // If exam sessions use it, the DB refuses and AllExceptionsFilter returns a 409.
    await this.programs.remove(program);
  }
}
