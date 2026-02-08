import { Test, TestingModule } from '@nestjs/testing';
import { UsersService } from './users.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { User, UserPlan } from './entities/user.entity';
import { Repository } from 'typeorm';
import { ConflictException } from '@nestjs/common';
import { CreateUserDto } from './dto/create-user.dto';

type MockRepository<T = any> = Partial<Record<keyof Repository<T>, jest.Mock>>;

const mockUserRepository: MockRepository<User> = {
  findOne: jest.fn(),
  create: jest.fn(),
  save: jest.fn(),
};

describe('UsersService', () => {
  let service: UsersService;
  let repository: MockRepository<User>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        {
          provide: getRepositoryToken(User),
          useValue: mockUserRepository,
        },
      ],
    }).compile();

    service = module.get<UsersService>(UsersService);
    repository = module.get(getRepositoryToken(User));
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    const createUserDto: CreateUserDto = {
      email: 'test@example.com',
    };

    it('should successfully create a user with a generated API key', async () => {
      mockUserRepository.findOne.mockResolvedValue(null);

      mockUserRepository.create.mockImplementation((dto) => dto as User);
      mockUserRepository.save.mockImplementation((user) =>
        Promise.resolve({ id: '1', ...user }),
      );

      const result = await service.create(createUserDto);

      expect(result).toHaveProperty('id', '1');
      expect(result.email).toEqual(createUserDto.email);
      expect(result.plan).toEqual(UserPlan.FREE); // Default plan

      expect(result.apiKey).toBeDefined();
      expect(result.apiKey.startsWith('usr_')).toBe(true);

      expect(repository.findOne).toHaveBeenCalledWith({
        where: { email: createUserDto.email },
      });
      expect(repository.save).toHaveBeenCalled();
    });

    it('should allow setting a specific plan (PRO)', async () => {
      mockUserRepository.findOne.mockResolvedValue(null);
      mockUserRepository.create.mockImplementation((dto) => dto);
      mockUserRepository.save.mockImplementation((u) => Promise.resolve(u));

      const proDto = { email: 'pro@test.com', plan: UserPlan.PRO };
      const result = await service.create(proDto);

      expect(result.plan).toEqual(UserPlan.PRO);
    });

    it('should throw ConflictException if email already exists', async () => {
      mockUserRepository.findOne.mockResolvedValue({
        id: 'existing_id',
        email: createUserDto.email,
      } as User);

      await expect(service.create(createUserDto)).rejects.toThrow(
        ConflictException,
      );

      expect(repository.create).not.toHaveBeenCalled();
      expect(repository.save).not.toHaveBeenCalled();
    });
  });

  describe('findByApiKey', () => {
    it('should return a user if api key exists', async () => {
      const apiKey = 'usr_12345';
      const expectedUser = { id: '1', email: 'test@test.com', apiKey } as User;

      mockUserRepository.findOne.mockResolvedValue(expectedUser);

      const result = await service.findByApiKey(apiKey);

      expect(result).toEqual(expectedUser);
      expect(repository.findOne).toHaveBeenCalledWith({ where: { apiKey } });
    });

    it('should return null if api key does not exist', async () => {
      mockUserRepository.findOne.mockResolvedValue(null);

      const result = await service.findByApiKey('invalid_key');

      expect(result).toBeNull();
    });
  });
});
