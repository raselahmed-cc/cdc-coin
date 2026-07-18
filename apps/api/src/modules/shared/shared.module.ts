import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PrismaModule } from './prisma.module';
import { RbacGuard } from './rbac.guard';
import { JwtAuthGuard } from './jwt-auth.guard';

@Module({
  imports: [
    PrismaModule,
    JwtModule.register({
      secret: process.env.JWT_SECRET ?? 'dev-secret',
      signOptions: { expiresIn: '15m' },
    }),
  ],
  providers: [RbacGuard, JwtAuthGuard],
  exports: [JwtModule, RbacGuard, JwtAuthGuard],
})
export class SharedModule {}
