import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { Role } from '../common/enums';
import { UsersService } from '../users/users.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';

@Injectable()
export class AuthService {
  // Compared against when the email is unknown so response time does not reveal which emails exist.
  private readonly dummyHash = bcrypt.hashSync('skillpass-timing-equalizer', 10);

  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService
  ) {}

  register(dto: RegisterDto) {
    return this.usersService.create({ ...dto, role: Role.Applicant });
  }

  async login(dto: LoginDto) {
    const user = await this.usersService.findByEmailWithPassword(dto.email);
    const matches = await bcrypt.compare(dto.password, user ? user.passwordHash : this.dummyHash);
    if (!user || !matches) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const accessToken = await this.jwtService.signAsync({ email: user.email, role: user.role }, { subject: user.id });
    return {
      accessToken,
      tokenType: 'Bearer',
      expiresIn: this.config.get<string>('JWT_EXPIRES_IN', '1h'),
      user: this.usersService.toPublic(user)
    };
  }
}
