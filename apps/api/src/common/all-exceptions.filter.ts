import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import * as Sentry from '@sentry/node';

interface ExpressResponse {
  status: (code: number) => ExpressResponse;
  json: (body: unknown) => void;
}
interface ExpressRequest {
  url?: string;
  method?: string;
}

/** Reports unhandled exceptions to Sentry (when configured) before letting
 * NestJS's normal HTTP error formatting take over, so 4xx client errors
 * (validation, auth) aren't noise but 5xx server errors are captured. */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<ExpressResponse>();
    const request = ctx.getRequest<ExpressRequest>();

    const isHttpException = exception instanceof HttpException;
    const status = isHttpException ? exception.getStatus() : HttpStatus.INTERNAL_SERVER_ERROR;
    const message = isHttpException ? exception.getResponse() : 'Internal server error';

    // Health-check failures (DB/Redis down, polled frequently by load
    // balancers/orchestrators) are an expected, already-monitored signal -
    // Prometheus/Grafana alerting owns them. Reporting each poll to Sentry
    // would just be duplicate noise on top of a real outage.
    const isHealthCheck = request.url?.startsWith('/api/health') ?? false;

    if (!isHealthCheck && (!isHttpException || status >= 500)) {
      this.logger.error(
        `Unhandled exception on ${request.method} ${request.url}: ${exception instanceof Error ? exception.stack : exception}`,
      );
      Sentry.captureException(exception, { extra: { url: request.url, method: request.method } });
    }

    response
      .status(status)
      .json(
        typeof message === 'string'
          ? { statusCode: status, message, path: request.url }
          : { statusCode: status, path: request.url, ...(message as object) },
      );
  }
}
