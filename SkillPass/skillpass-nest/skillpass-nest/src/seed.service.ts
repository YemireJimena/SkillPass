import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcryptjs';
import { Repository } from 'typeorm';
import { AcademicProgram } from './academic-programs/academic-program.entity';
import { Role } from './common/enums';
import { User } from './users/user.entity';

/** On startup: creates the first admin and the starter programs if they do not exist yet. */
@Injectable()
export class SeedService implements OnApplicationBootstrap {
  private readonly logger = new Logger(SeedService.name);

  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
    @InjectRepository(AcademicProgram) private readonly programs: Repository<AcademicProgram>,
    private readonly config: ConfigService
  ) {}

  async onApplicationBootstrap() {
    await this.seedAdmin();
    await this.seedPrograms();
  }

  private async seedAdmin() {
    const emailAddress = String(this.config.get('ADMIN_EMAIL', '')).trim().toLowerCase();
    const password = String(this.config.get('ADMIN_PASSWORD', ''));
    if (!emailAddress || password.length < 8) {
      this.logger.warn('ADMIN_EMAIL / ADMIN_PASSWORD (min 8 chars) not set; skipping admin seeding');
      return;
    }
    if (await this.users.findOne({ where: { emailAddress } })) {
      return;
    }
    await this.users.save(
      this.users.create({
        fullName: 'System Administrator',
        emailAddress,
        passwordHash: await bcrypt.hash(password, Number(this.config.get('BCRYPT_SALT_ROUNDS', 10))),
        userRole: Role.Admin
      })
    );
    this.logger.log(`Admin account created: ${emailAddress}`);
  }

  private async seedPrograms() {
    if ((await this.programs.count()) > 0) {
      return;
    }
    await this.programs.save([
      this.programs.create({ programCode: 'BSIT', programName: 'Bachelor of Science in Information Technology', cutoffScore: 75, questionBankCategory: 18, questionCount: 10, timeLimitMinutes: 30 }),
      this.programs.create({ programCode: 'BSCS', programName: 'Bachelor of Science in Computer Science', cutoffScore: 80, questionBankCategory: 18, questionCount: 10, timeLimitMinutes: 30 }),
      this.programs.create({ programCode: 'GENED', programName: 'General Education Placement', cutoffScore: 60, questionBankCategory: 9, difficulty: 'easy', questionCount: 10, timeLimitMinutes: 20 })
    ]);
    this.logger.log('Seeded 3 starter academic programs (BSIT, BSCS, GENED)');
  }
}
