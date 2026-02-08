import {
  Controller,
  Post,
  Body,
  Get,
  Headers,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { UsersService } from './users.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UrlsService } from '../urls/urls.service';
import { ApiSecurity, ApiTags } from '@nestjs/swagger';
import { ApiKeyGuard } from '../auth/guards/api-key.guard';
import { ActiveUser } from '../common/decorators/active-user.decorator';
import { User } from './entities/user.entity';

@ApiTags('Users')
@Controller('user')
export class UsersController {
  constructor(
    private readonly usersService: UsersService,
    private readonly urlsService: UrlsService,
  ) {}

  @Post()
  create(@Body() createUserDto: CreateUserDto) {
    return this.usersService.create(createUserDto);
  }

  @Get('usage')
  @ApiSecurity('x-api-key')
  @UseGuards(ApiKeyGuard)
  async getUsage(@ActiveUser() user: User) {
    return this.urlsService.getUsageDetails(user);
  }
}
