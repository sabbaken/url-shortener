import { IsUrl, IsNotEmpty } from 'class-validator';

export class CreateUrlDto {
  @IsNotEmpty()
  @IsUrl({}, { message: 'Invalid URL format' })
  originalUrl: string;
}
