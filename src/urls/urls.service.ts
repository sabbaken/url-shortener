import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  InternalServerErrorException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, Repository } from 'typeorm';
import { Url } from './entities/url.entity';
import * as crypto from 'crypto';
import { AnalyticsService } from '../analytics/analytics.service';
import { User, UserPlan } from '../users/entities/user.entity';
import { startOfMonth, endOfMonth } from 'date-fns';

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

    const shortCode = await this.generateUniqueShortCode();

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

  async getUsageDetails(user: User) {
    const now = new Date();
    const firstDay = startOfMonth(now);
    const lastDay = endOfMonth(now);

    const count = await this.urlRepository.count({
      where: {
        user: { id: user.id },
        createdAt: Between(firstDay, lastDay),
      },
    });

    const limit = this.LIMITS[user.plan];

    return {
      plan: user.plan,
      month: now.toLocaleString('default', { month: 'long', year: 'numeric' }),
      usage: count,
      limit: limit,
      remaining: Math.max(0, limit - count),
    };
  }

  private async checkQuota(user: User) {
    const { usage, limit } = await this.getUsageDetails(user);

    if (usage >= limit) {
      throw new BadRequestException(
        `Monthly quota reached for ${user.plan} plan (${limit} URLs/month)`,
      );
    }
  }

  // LIMITATION:
  // This involves random guessing. It gets slow as the database fills up and can fail
  // if two users grab the same code at the exact same time.
  //
  // BETTER WAY:
  // Use a simple number counter (like the database ID 1, 2, 3...) and convert it to
  // letters (Base62). This guarantees a unique code instantly without checking.
  private async generateUniqueShortCode(): Promise<string> {
    const MAX_RETRIES = 10;
    for (let i = 0; i < MAX_RETRIES; i++) {
      const shortCode = this.generateShortCode();

      const existing = await this.urlRepository.findOne({
        where: { shortCode },
        select: ['id'],
      });

      if (!existing) {
        return shortCode;
      }
    }

    throw new InternalServerErrorException(
      'Failed to generate unique short code. Please try again.',
    );
  }

  private generateShortCode(): string {
    return crypto.randomBytes(4).toString('hex').slice(0, 6);
  }
}
