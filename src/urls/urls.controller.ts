import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Req,
  Request,
  Res,
  UseGuards,
} from '@nestjs/common';
import { UrlsService } from './urls.service';
import { Response } from 'express';
import { ApiKeyGuard } from '../auth/guards/api-key.guard';
import { AnalyticsService } from '../analytics/analytics.service';
import { CreateUrlDto } from './dto/create-url.dto';

@Controller()
export class UrlsController {
  constructor(
    private readonly urlsService: UrlsService,
    private readonly analyticsService: AnalyticsService,
  ) {}

  @Post('url/shorten')
  @UseGuards(ApiKeyGuard)
  async shorten(@Request() req, @Body() dto: CreateUrlDto) {
    const result = await this.urlsService.shorten(req.user, dto.originalUrl);
    return {
      ...result,
      shortUrl: `${process.env.BASE_URL || 'http://localhost:3000'}/${result.shortCode}`,
    };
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

  @Get('url/:shortCode/stats')
  @UseGuards(ApiKeyGuard)
  async getStats(@Request() req, @Param('shortCode') shortCode: string) {
    return this.urlsService.getStats(req.user, shortCode);
  }
}
