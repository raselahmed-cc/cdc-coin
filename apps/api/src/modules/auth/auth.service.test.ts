import { Test, TestingModule } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import { AuthService } from './auth.service';
import { PrismaService } from '../shared/prisma.service';

describe('AuthService', () => {
  let service: AuthService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        {
          provide: PrismaService,
          useValue: {
            user: { findUnique: jest.fn().mockResolvedValue({ id: 'u1', email: 'test@example.com', passwordHash: 'secret' }) },
            session: { create: jest.fn().mockResolvedValue({}) },
            findFirst: jest.fn(),
          },
        },
        {
          provide: JwtService,
          useValue: {
            signAsync: jest.fn().mockResolvedValue('token'),
            verifyAsync: jest.fn().mockResolvedValue({ sub: 'u1', type: 'refresh' }),
          },
        },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  it('issues tokens for valid email credentials', async () => {
    const tokens = await service.loginWithEmail('test@example.com', 'secret');
    expect(tokens.accessToken).toBeDefined();
    expect(tokens.refreshToken).toBeDefined();
  });

  it('rejects invalid credentials', async () => {
    await expect(service.loginWithEmail('test@example.com', 'wrong')).rejects.toThrow('Invalid credentials');
  });
});
