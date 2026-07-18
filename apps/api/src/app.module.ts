import { Module } from '@nestjs/common';
import { GraphQLModule } from '@nestjs/graphql';
import { ApolloDriver, ApolloDriverConfig } from '@nestjs/apollo';
import { BullModule } from '@nestjs/bullmq';
import { TerminusModule } from '@nestjs/terminus';
import { ScheduleModule } from '@nestjs/schedule';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from './modules/auth/auth.module';
import { HealthModule } from './modules/health/health.module';
import { UsersModule } from './modules/users/users.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { SharedModule } from './modules/shared/shared.module';
import { PrismaModule } from './modules/shared/prisma.module';
import { MetricsService } from './common/metrics.service';
import { LoggingInterceptor } from './common/logging.interceptor';
import { WebSocketModule } from './modules/shared/websocket.module';
import { BlockchainModule } from './modules/blockchain/blockchain.module';

@Module({
  imports: [
    GraphQLModule.forRoot<ApolloDriverConfig>({
      driver: ApolloDriver,
      autoSchemaFile: true,
      playground: true,
      introspection: true,
    }),
    BullModule.forRoot({
      connection: {
        host: process.env.REDIS_HOST ?? 'localhost',
        port: Number(process.env.REDIS_PORT ?? 6379),
      },
    }),
    TerminusModule,
    ScheduleModule.forRoot(),
    PrismaModule,
    SharedModule,
    WebSocketModule,
    BlockchainModule,
    AuthModule,
    UsersModule,
    NotificationsModule,
    HealthModule,
  ],
  controllers: [AppController],
  providers: [AppService, MetricsService, LoggingInterceptor],
})
export class AppModule {}
