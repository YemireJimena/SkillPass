import { ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { UsersService } from '../users/users.service';
import { LoginDto } from './dto/login.dto';

@Injectable()
export class AuthService {
  // Compared against when the email is unknown so response time does not reveal which emails exist.
  private readonly dummyHash = bcrypt.hashSync('skillpass-timing-equalizer', 10);

  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService
  ) {}

  async login(dto: LoginDto) {
    const user = await this.usersService.findByEmailWithPassword(dto.emailAddress);
    const matches = await bcrypt.compare(dto.password, user ? user.passwordHash : this.dummyHash);
    if (!user || !matches) {
      throw new UnauthorizedException('Invalid email or password');
    }
    if (!user.isActive) {
      throw new ForbiddenException('This account has been deactivated');
    }

    // The JWT carries the user id (subject) and role, signed with the secret key.
    const accessToken = await this.jwtService.signAsync(
      { email: user.emailAddress, role: user.userRole },
      { subject: String(user.userId) }
    );
    return {
      accessToken,
      tokenType: 'Bearer',
      expiresIn: this.config.get<string>('JWT_EXPIRES_IN', '1h'),
      user: this.usersService.toPublic(user)
    };
  }
}
