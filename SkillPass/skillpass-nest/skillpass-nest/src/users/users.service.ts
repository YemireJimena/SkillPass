import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcryptjs';
import { FindOptionsWhere, Repository } from 'typeorm';
import { AuthUser } from '../auth/auth-user.interface';
import { Role } from '../common/enums';
import { CreateUserDto } from './dto/create-user.dto';
import { ListUsersQueryDto } from './dto/list-users-query.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { User } from './user.entity';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
    private readonly config: ConfigService
  ) {}

  private get saltRounds(): number {
    return Number(this.config.get('BCRYPT_SALT_ROUNDS', 10));
  }

  /** Never expose the password hash. */
  toPublic(user: User) {
    const { passwordHash, ...safe } = user;
    return safe;
  }

  /** Public sign-up creates Applicants. Only an Admin can create Evaluator/Admin accounts. */
  async create(dto: CreateUserDto, actor?: AuthUser) {
    const role = dto.userRole ?? Role.Applicant;
    if (role !== Role.Applicant && actor?.role !== Role.Admin) {
      throw new ForbiddenException('Only administrators can create Evaluator or Admin accounts');
    }
    const existing = await this.users.findOne({ where: { emailAddress: dto.emailAddress } });
    if (existing) {
      throw new ConflictException(`The email address '${dto.emailAddress}' is already registered.`);
    }
    const user = this.users.create({
      fullName: dto.fullName,
      emailAddress: dto.emailAddress,
      passwordHash: await bcrypt.hash(dto.password, this.saltRounds),
      userRole: role
    });
    return this.toPublic(await this.users.save(user));
  }

  /** Used by login only: loads the hidden password hash. */
  findByEmailWithPassword(emailAddress: string): Promise<User | null> {
    return this.users
      .createQueryBuilder('user')
      .addSelect('user.passwordHash')
      .where('user.emailAddress = :emailAddress', { emailAddress })
      .getOne();
  }

  findAll(query: ListUsersQueryDto) {
    const where: FindOptionsWhere<User> = {};
    if (query.userRole) where.userRole = query.userRole;
    return this.users.find({ where, order: { userId: 'ASC' } });
  }

  private assertAccess(id: number, actor: AuthUser) {
    if (actor.role !== Role.Admin && actor.id !== id) {
      throw new ForbiddenException('You can only access your own account');
    }
  }

  async findOne(id: number, actor: AuthUser) {
    this.assertAccess(id, actor);
    const user = await this.users.findOne({ where: { userId: id } });
    if (!user) {
      throw new NotFoundException(`No user exists with User ID ${id}.`);
    }
    return user;
  }

  async update(id: number, dto: UpdateUserDto, actor: AuthUser) {
    this.assertAccess(id, actor);
    if (dto.userRole !== undefined && actor.role !== Role.Admin) {
      throw new ForbiddenException('Only administrators can change roles');
    }
    const user = await this.users.findOne({ where: { userId: id } });
    if (!user) {
      throw new NotFoundException(`No user exists with User ID ${id}.`);
    }
    if (dto.emailAddress && dto.emailAddress !== user.emailAddress) {
      const taken = await this.users.findOne({ where: { emailAddress: dto.emailAddress } });
      if (taken) {
        throw new ConflictException(`The email address '${dto.emailAddress}' is already registered.`);
      }
      user.emailAddress = dto.emailAddress;
    }
    if (dto.fullName !== undefined) user.fullName = dto.fullName;
    if (dto.userRole !== undefined) user.userRole = dto.userRole;
    if (dto.password !== undefined) user.passwordHash = await bcrypt.hash(dto.password, this.saltRounds);
    return this.toPublic(await this.users.save(user));
  }

  /** Deactivates the account (soft delete): exam history is kept and the user can no longer log in. */
  async deactivate(id: number, actor: AuthUser) {
    if (id === actor.id) {
      throw new BadRequestException('You cannot deactivate your own account');
    }
    const user = await this.users.findOne({ where: { userId: id } });
    if (!user) {
      throw new NotFoundException(`No user exists with User ID ${id}.`);
    }
    user.isActive = false;
    await this.users.save(user);
  }
}
