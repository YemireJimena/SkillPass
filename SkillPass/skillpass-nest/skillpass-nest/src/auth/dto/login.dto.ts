import { Transform } from 'class-transformer';
import { IsEmail, IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class LoginDto {
  @Transform(({ value }) => (typeof value === 'string' ? value.trim().toLowerCase() : value))
  @IsEmail({}, { message: 'emailAddress must be a valid email address' })
  emailAddress: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(128)
  password: string;
}
