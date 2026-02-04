import { IsEmail, IsEnum, IsOptional } from 'class-validator';
import { UserPlan } from '../entities/user.entity';

export class CreateUserDto {
  @IsEmail()
  email: string;

  @IsOptional()
  @IsEnum(UserPlan)
  plan?: UserPlan;
}
