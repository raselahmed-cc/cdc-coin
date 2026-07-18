import './instrument';
import 'reflect-metadata';
import helmet from 'helmet';
import compression from 'compression';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { LoggingInterceptor } from './common/logging.interceptor';
import { MetricsService } from './common/metrics.service';
import { AllExceptionsFilter } from './common/all-exceptions.filter';

export async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);

  // Strict CSP in production; relaxed in dev so the Swagger UI at /api/docs
  // (which injects inline bootstrap script/style) keeps working locally.
  app.use(
    helmet({
      contentSecurityPolicy:
        process.env.NODE_ENV === 'production'
          ? {
              directives: {
                defaultSrc: ["'self'"],
                scriptSrc: ["'self'"],
                styleSrc: ["'self'", "'unsafe-inline'"],
                imgSrc: ["'self'", 'data:'],
                connectSrc: ["'self'"],
                frameAncestors: ["'none'"],
              },
            }
          : false,
      crossOriginResourcePolicy: { policy: 'same-site' },
    }),
  );
  app.use(compression());
  app.enableCors({
    origin: process.env.WEB_APP_URL ?? 'http://localhost:3000',
    credentials: true,
  });
  app.setGlobalPrefix('api');
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  app.useGlobalInterceptors(new LoggingInterceptor());
  app.useGlobalFilters(new AllExceptionsFilter());
  app.enableShutdownHooks();

  const config = new DocumentBuilder()
    .setTitle('CDC Platform API')
    .setDescription('Enterprise cryptocurrency platform API foundation')
    .setVersion('0.1.0')
    .addBearerAuth()
    .build();

  const document = SwaggerModule.createDocument(app, config);
  if (process.env.NODE_ENV !== 'test') {
    SwaggerModule.setup('docs', app, document);
  }

  const metricsService = app.get(MetricsService);
  metricsService.registerMetricsEndpoint(app);

  if (process.env.NODE_ENV !== 'test') {
    await app.listen(process.env.PORT ?? 3001);
  }
}

if (require.main === module) {
  void bootstrap().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
