import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcryptjs';
import { Repository } from 'typeorm';
import { AcademicProgram } from './academic-programs/academic-program.entity';
import { Difficulty, Role } from './common/enums';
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
    const email = String(this.config.get('ADMIN_EMAIL', '')).trim().toLowerCase();
    const password = String(this.config.get('ADMIN_PASSWORD', ''));
    if (!email || password.length < 8) {
      this.logger.warn('ADMIN_EMAIL / ADMIN_PASSWORD (min 8 chars) not set; skipping admin seeding');
      return;
    }
    if (await this.users.findOne({ where: { email } })) {
      return;
    }
    await this.users.save(
      this.users.create({
        email,
        passwordHash: await bcrypt.hash(password, Number(this.config.get('BCRYPT_SALT_ROUNDS', 10))),
        firstName: 'System',
        lastName: 'Administrator',
        role: Role.Admin
      })
    );
    this.logger.log(`Admin account created: ${email}`);
  }

  private async seedPrograms() {
    if ((await this.programs.count()) > 0) {
      return;
    }
    await this.programs.save([
      this.programs.create({ code: 'GEN-101', name: 'General Knowledge Placement', description: 'Broad general knowledge placement exam.', questionBankCategory: 9, difficulty: Difficulty.Easy, questionCount: 10, timeLimitMinutes: 20, passingScore: 60 }),
      this.programs.create({ code: 'SCI-101', name: 'Science and Nature Placement', description: 'Foundational science and nature competency.', questionBankCategory: 17, difficulty: Difficulty.Medium, questionCount: 10, timeLimitMinutes: 20, passingScore: 60 }),
      this.programs.create({ code: 'CS-101', name: 'Computer Science Placement', description: 'Introductory computing competency assessment.', questionBankCategory: 18, difficulty: Difficulty.Medium, questionCount: 10, timeLimitMinutes: 20, passingScore: 70 }),
      this.programs.create({ code: 'MATH-101', name: 'Mathematics Placement', description: 'Foundational mathematics competency assessment.', questionBankCategory: 19, difficulty: Difficulty.Medium, questionCount: 10, timeLimitMinutes: 25, passingScore: 70 })
    ]);
    this.logger.log('Seeded 4 starter academic programs');
  }
}
