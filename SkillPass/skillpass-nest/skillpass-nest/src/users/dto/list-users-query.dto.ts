import { IsEnum, IsOptional } from 'class-validator';
import { Role } from '../../common/enums';

export class ListUsersQueryDto {
  @IsOptional()
  @IsEnum(Role)
  userRole?: Role;
}
