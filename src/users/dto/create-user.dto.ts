import { IsEmail, IsEnum, IsOptional } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { UserPlan } from '../entities/user.entity';

export class CreateUserDto {
  @ApiProperty({
    example: 'user@example.com',
    description: 'The email address of the user',
  })
  @IsEmail()
  email: string;

  @ApiPropertyOptional({
    enum: UserPlan,
    description: 'The subscription plan of the user',
    default: UserPlan.FREE,
  })
  @IsOptional()
  @IsEnum(UserPlan)
  plan?: UserPlan;
}
