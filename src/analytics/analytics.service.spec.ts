import { Test, TestingModule } from '@nestjs/testing';
import { AnalyticsService } from './analytics.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { UrlClick } from './entities/analytics.entity';
import { Repository } from 'typeorm';
import { Url } from '../urls/entities/url.entity';

type MockRepository<T = any> = Partial<Record<keyof Repository<T>, jest.Mock>>;

describe('AnalyticsService', () => {
  let service: AnalyticsService;
  let clickRepository: MockRepository<UrlClick>;

  const mockClickRepository: MockRepository<UrlClick> = {
    create: jest.fn(),
    save: jest.fn(),
    count: jest.fn(),
    find: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AnalyticsService,
        {
          provide: getRepositoryToken(UrlClick),
          useValue: mockClickRepository,
        },
      ],
    }).compile();

    service = module.get<AnalyticsService>(AnalyticsService);
    clickRepository = module.get(getRepositoryToken(UrlClick));
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('logClick', () => {
    it('should create and save a new click record', async () => {
      // Arrange
      const mockUrl = {
        id: 'url-123',
        originalUrl: 'http://google.com',
      } as Url;
      const ipAddress = '192.168.1.1';
      const userAgent = 'Mozilla/5.0';

      const createdClick = {
        id: 'click-1',
        url: mockUrl,
        ipAddress,
        userAgent,
        timestamp: new Date(),
      };

      mockClickRepository.create.mockReturnValue(createdClick);
      mockClickRepository.save.mockResolvedValue(createdClick);

      await service.logClick(mockUrl, ipAddress, userAgent);

      expect(clickRepository.create).toHaveBeenCalledWith({
        url: mockUrl,
        ipAddress,
        userAgent,
      });
      expect(clickRepository.save).toHaveBeenCalledWith(createdClick);
    });
  });

  describe('getStatsByUrlId', () => {
    it('should return total clicks and history for a given URL ID', async () => {
      const urlId = 'url-123';
      const expectedCount = 5;
      const expectedHistory = [
        { id: '1', ipAddress: '1.1.1.1' },
        { id: '2', ipAddress: '2.2.2.2' },
      ] as UrlClick[];

      mockClickRepository.count.mockResolvedValue(expectedCount);
      mockClickRepository.find.mockResolvedValue(expectedHistory);

      const result = await service.getStatsByUrlId(urlId);

      expect(result).toEqual({
        totalClicks: expectedCount,
        history: expectedHistory,
      });

      expect(clickRepository.count).toHaveBeenCalledWith({
        where: { url: { id: urlId } },
      });

      expect(clickRepository.find).toHaveBeenCalledWith({
        where: { url: { id: urlId } },
        order: { timestamp: 'DESC' },
        take: 50,
      });
    });

    it('should return empty history and 0 count if no clicks exist', async () => {
      const urlId = 'unused-url';
      mockClickRepository.count.mockResolvedValue(0);
      mockClickRepository.find.mockResolvedValue([]);

      const result = await service.getStatsByUrlId(urlId);

      expect(result).toEqual({
        totalClicks: 0,
        history: [],
      });
    });
  });
});
