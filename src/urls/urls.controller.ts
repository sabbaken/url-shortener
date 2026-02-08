import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { UrlsService } from './urls.service';
import { Response } from 'express';
import { ApiKeyGuard } from '../auth/guards/api-key.guard';
import { AnalyticsService } from '../analytics/analytics.service';
import { CreateUrlDto } from './dto/create-url.dto';
import { ConfigService } from '@nestjs/config';
import { ApiSecurity, ApiTags } from '@nestjs/swagger';
import { ActiveUser } from '../common/decorators/active-user.decorator';
import { User } from '../users/entities/user.entity';

@ApiTags('Urls')
@Controller()
export class UrlsController {
  constructor(
    private readonly urlsService: UrlsService,
    private readonly analyticsService: AnalyticsService,
    private readonly configService: ConfigService,
  ) {}

  @Post('url/shorten')
  @ApiSecurity('x-api-key')
  @UseGuards(ApiKeyGuard)
  async shorten(@ActiveUser() user: User, @Body() dto: CreateUrlDto) {
    const result = await this.urlsService.shorten(user, dto.originalUrl);

    const baseUrl = this.configService.get<string>(
      'BASE_URL',
      'http://localhost:3000',
    );

    const { user: owner, ...urlData } = result;

    return {
      ...urlData,
      shortUrl: `${baseUrl}/${result.shortCode}`,
    };
  }

  @Get('url/:shortCode/stats')
  @ApiSecurity('x-api-key')
  @UseGuards(ApiKeyGuard)
  async getStats(
    @ActiveUser() user: User,
    @Param('shortCode') shortCode: string,
  ) {
    return this.urlsService.getStats(user, shortCode);
  }

  @Get(':shortCode')
  async redirect(
    @Param('shortCode') shortCode: string,
    @Res() res: Response,
    @Req() req: any,
  ) {
    const url = await this.urlsService.getOriginalUrl(shortCode);

    const ip = req.ip || req.connection.remoteAddress;
    const agent = req.headers['user-agent'] || 'unknown';
    this.analyticsService
      .logClick(url, ip, agent)
      .catch((err) => console.error('Analytics Error', err));

    return res.redirect(301, url.originalUrl);
  }
}
