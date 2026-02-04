import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, Repository } from 'typeorm';
import { Url } from './entities/url.entity';
import * as crypto from 'crypto';
import { AnalyticsService } from '../analytics/analytics.service';
import { User, UserPlan } from '../users/entities/user.entity';

@Injectable()
export class UrlsService {
  constructor(
    @InjectRepository(Url)
    private readonly urlRepository: Repository<Url>,
    private readonly analyticsService: AnalyticsService,
  ) {}

  private readonly LIMITS = {
    [UserPlan.FREE]: 10,
    [UserPlan.PRO]: 100,
  };

  async shorten(user: User, originalUrl: string) {
    await this.checkQuota(user);

    const shortCode = this.generateShortCode();

    const url = this.urlRepository.create({
      originalUrl,
      shortCode,
      user,
    });

    return await this.urlRepository.save(url);
  }

  async getOriginalUrl(shortCode: string): Promise<Url> {
    const url = await this.urlRepository.findOne({ where: { shortCode } });
    if (!url) {
      throw new NotFoundException('Short URL not found');
    }
    return url;
  }

  async getStats(user: User, shortCode: string) {
    const url = await this.urlRepository.findOne({
      where: { shortCode },
      relations: ['user'],
    });

    if (!url) throw new NotFoundException('URL not found');

    if (url.user.id !== user.id) {
      throw new ForbiddenException('You can only view stats for your own URLs');
    }

    if (user.plan !== UserPlan.PRO) {
      throw new ForbiddenException('Analytics is a PRO feature');
    }

    return this.analyticsService.getStatsByUrlId(url.id);
  }

  private async checkQuota(user: User) {
    const now = new Date();
    const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
    const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0);

    const count = await this.urlRepository.count({
      where: {
        user: { id: user.id },
        createdAt: Between(firstDay, lastDay),
      },
    });

    const limit = this.LIMITS[user.plan];
    if (count >= limit) {
      throw new BadRequestException(
        `Monthly quota reached for ${user.plan} plan (${limit} URLs/month)`,
      );
    }
  }

  private generateShortCode(): string {
    return crypto.randomBytes(4).toString('hex').slice(0, 6);
  }
}
