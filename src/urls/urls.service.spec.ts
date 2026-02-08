import { Test, TestingModule } from '@nestjs/testing';
import { UrlsService } from './urls.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Url } from './entities/url.entity';
import { AnalyticsService } from '../analytics/analytics.service';
import { User, UserPlan } from '../users/entities/user.entity';
import { Repository } from 'typeorm';
import { BadRequestException, ForbiddenException } from '@nestjs/common';

const mockAnalyticsService = {
  getStatsByUrlId: jest.fn(),
};

type MockRepository<T = any> = Partial<Record<keyof Repository<T>, jest.Mock>>;
const mockUrlRepository: MockRepository<Url> = {
  create: jest.fn(),
  save: jest.fn(),
  findOne: jest.fn(),
  count: jest.fn(),
};

describe('UrlsService', () => {
  let service: UrlsService;
  let repository: MockRepository<Url>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UrlsService,
        {
          provide: getRepositoryToken(Url),
          useValue: mockUrlRepository,
        },
        {
          provide: AnalyticsService,
          useValue: mockAnalyticsService,
        },
      ],
    }).compile();

    service = module.get<UrlsService>(UrlsService);
    repository = module.get(getRepositoryToken(Url));
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('shorten', () => {
    it('should create a short URL if quota is not exceeded', async () => {
      const user = { id: 'user1', plan: UserPlan.FREE } as User;
      const originalUrl = 'https://google.com';

      mockUrlRepository.count.mockResolvedValue(0);
      mockUrlRepository.findOne.mockResolvedValue(null);

      const expectedUrl = { id: '1', shortCode: '123456', originalUrl, user };
      mockUrlRepository.create.mockReturnValue(expectedUrl);
      mockUrlRepository.save.mockResolvedValue(expectedUrl);

      const result = await service.shorten(user, originalUrl);

      expect(result).toEqual(expectedUrl);
      expect(mockUrlRepository.save).toHaveBeenCalled();
    });

    it('should throw BadRequestException if quota is reached', async () => {
      const user = { id: 'user1', plan: UserPlan.FREE } as User;
      mockUrlRepository.count.mockResolvedValue(10);

      await expect(service.shorten(user, 'https://test.com')).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('getStats', () => {
    it('should throw Forbidden if user is FREE plan', async () => {
      const user = { id: 'u1', plan: UserPlan.FREE } as User;
      const url = { id: 'url1', user: { id: 'u1' } } as Url;

      mockUrlRepository.findOne.mockResolvedValue(url);

      await expect(service.getStats(user, 'shortCode')).rejects.toThrow(
        ForbiddenException,
      );
    });

    it('should throw Forbidden if user does not own the URL', async () => {
      const user = { id: 'u1', plan: UserPlan.PRO } as User;
      const url = { id: 'url1', user: { id: 'u2' } } as Url;

      mockUrlRepository.findOne.mockResolvedValue(url);

      await expect(service.getStats(user, 'shortCode')).rejects.toThrow(
        ForbiddenException,
      );
    });

    it('should return stats if user is PRO and owns URL', async () => {
      const user = { id: 'u1', plan: UserPlan.PRO } as User;
      const url = { id: 'url1', user: { id: 'u1' } } as Url;
      const stats = { totalClicks: 5, history: [] };

      mockUrlRepository.findOne.mockResolvedValue(url);
      mockAnalyticsService.getStatsByUrlId.mockResolvedValue(stats);

      const result = await service.getStats(user, 'shortCode');
      expect(result).toEqual(stats);
    });
  });
});
