import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Url } from '../urls/entities/url.entity';
import { UrlClick } from './entities/analytics.entity';

@Injectable()
export class AnalyticsService {
  constructor(
    @InjectRepository(UrlClick)
    private readonly clickRepository: Repository<UrlClick>,
  ) {}

  async logClick(url: Url, ipAddress: string, userAgent: string) {
    const click = this.clickRepository.create({
      url,
      ipAddress,
      userAgent,
    });
    await this.clickRepository.save(click);
  }

  async getStatsByUrlId(urlId: string) {
    const count = await this.clickRepository.count({
      where: { url: { id: urlId } },
    });

    const history = await this.clickRepository.find({
      where: { url: { id: urlId } },
      order: { timestamp: 'DESC' },
      take: 50,
    });

    return { totalClicks: count, history };
  }
}
