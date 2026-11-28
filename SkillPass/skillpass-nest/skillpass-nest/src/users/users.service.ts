import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcryptjs';
import { FindOptionsWhere, Repository } from 'typeorm';
import { AuthUser } from '../auth/auth-user.interface';
import { Role } from '../common/enums';
import { toPage } from '../common/helpers';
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

  async create(dto: CreateUserDto) {
    const existing = await this.users.findOne({ where: { email: dto.email } });
    if (existing) {
      throw new ConflictException('Email is already registered');
    }
    const user = this.users.create({
      email: dto.email,
      passwordHash: await bcrypt.hash(dto.password, this.saltRounds),
      firstName: dto.firstName,
      lastName: dto.lastName,
      role: dto.role ?? Role.Applicant
    });
    return this.toPublic(await this.users.save(user));
  }

  /** Used by login only: loads the hidden password hash. */
  findByEmailWithPassword(email: string): Promise<User | null> {
    return this.users
      .createQueryBuilder('user')
      .addSelect('user.passwordHash')
      .where('user.email = :email', { email })
      .getOne();
  }

  async findAll(query: ListUsersQueryDto) {
    const where: FindOptionsWhere<User> = {};
    if (query.role) {
      where.role = query.role;
    }
    const [items, total] = await this.users.findAndCount({
      where,
      order: { createdAt: 'DESC' },
      skip: (query.page - 1) * query.limit,
      take: query.limit
    });
    return toPage(items, total, query.page, query.limit);
  }

  private assertAccess(id: string, actor: AuthUser) {
    if (actor.role !== Role.Admin && actor.id !== id) {
      throw new ForbiddenException('You can only access your own account');
    }
  }

  async findOne(id: string, actor: AuthUser) {
    this.assertAccess(id, actor);
    const user = await this.users.findOne({ where: { id } });
    if (!user) {
      throw new NotFoundException(`User ${id} not found`);
    }
    return user;
  }

  async update(id: string, dto: UpdateUserDto, actor: AuthUser) {
    this.assertAccess(id, actor);
    if (dto.role !== undefined && actor.role !== Role.Admin) {
      throw new ForbiddenException('Only administrators can change roles');
    }
    const user = await this.users.findOne({ where: { id } });
    if (!user) {
      throw new NotFoundException(`User ${id} not found`);
    }
    if (dto.email && dto.email !== user.email) {
      const taken = await this.users.findOne({ where: { email: dto.email } });
      if (taken) {
        throw new ConflictException('Email is already registered');
      }
      user.email = dto.email;
    }
    if (dto.firstName !== undefined) user.firstName = dto.firstName;
    if (dto.lastName !== undefined) user.lastName = dto.lastName;
    if (dto.role !== undefined) user.role = dto.role;
    if (dto.password !== undefined) user.passwordHash = await bcrypt.hash(dto.password, this.saltRounds);
    return this.toPublic(await this.users.save(user));
  }

  async remove(id: string, actor: AuthUser) {
    if (id === actor.id) {
      throw new BadRequestException('You cannot delete your own account');
    }
    const user = await this.users.findOne({ where: { id } });
    if (!user) {
      throw new NotFoundException(`User ${id} not found`);
    }
    await this.users.remove(user); // FK errors (user has exams) become a 409 via QueryFailedFilter
  }
}
