import { OmitType } from '@nestjs/mapped-types';
import { CreateUserDto } from '../../users/dto/create-user.dto';

// Public sign-up can never choose a role (always Applicant).
export class RegisterDto extends OmitType(CreateUserDto, ['role'] as const) {}
