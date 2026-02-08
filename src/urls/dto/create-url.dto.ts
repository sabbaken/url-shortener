import { IsNotEmpty, IsUrl } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateUrlDto {
  @ApiProperty({
    description: 'The destination URL you want to shorten',
    example: 'https://example.com',
  })
  @IsNotEmpty()
  @IsUrl({}, { message: 'Invalid URL format' })
  originalUrl: string;
}
