import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../shared/prisma.service';

export interface AuthPayload {
  sub: string;
  email: string;
  role: string;
}

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  getStatus(): string {
    return 'Authentication skeleton ready';
  }

  async loginWithEmail(email: string, password: string): Promise<TokenPair> {
    const user = await this.prisma.user.findUnique({ where: { email } });

    if (!user || user.passwordHash !== password) {
      throw new UnauthorizedException('Invalid credentials');
    }

    return this.issueTokens(user.id, user.email, 'USER');
  }

  async issueTokens(userId: string, email: string, role: string): Promise<TokenPair> {
    const payload: AuthPayload = { sub: userId, email, role };
    const accessToken = await this.jwtService.signAsync(payload, { expiresIn: '15m' });
    const refreshToken = await this.jwtService.signAsync({ sub: userId, type: 'refresh' }, { expiresIn: '7d' });

    await this.prisma.session.create({
      data: {
        userId,
        tokenHash: refreshToken,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
    });

    return { accessToken, refreshToken };
  }

  async validateJwtPayload(payload: AuthPayload): Promise<AuthPayload> {
    return payload;
  }

  async refreshToken(token: string): Promise<TokenPair> {
    const payload = await this.jwtService.verifyAsync(token).catch(() => {
      throw new UnauthorizedException('Invalid refresh token');
    });

    if (payload.type !== 'refresh') {
      throw new UnauthorizedException('Invalid refresh token');
    }

    const session = await this.prisma.session.findFirst({
      where: { tokenHash: token, status: 'ACTIVE' },
    });

    if (!session) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    const user = await this.prisma.user.findUnique({ where: { id: payload.sub } });
    if (!user) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    return this.issueTokens(user.id, user.email, 'USER');
  }
}
