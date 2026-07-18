import { Injectable, INestApplication } from '@nestjs/common';
import { Registry, collectDefaultMetrics, Counter, Gauge } from 'prom-client';

@Injectable()
export class MetricsService {
  private readonly registry = new Registry();
  private readonly requestsCounter: Counter<string>;
  private readonly activeConnectionsGauge: Gauge<string>;

  constructor() {
    collectDefaultMetrics({ register: this.registry });
    this.requestsCounter = new Counter({
      name: 'cdc_api_requests_total',
      help: 'Total number of API requests',
      registers: [this.registry],
    });
    this.activeConnectionsGauge = new Gauge({
      name: 'cdc_api_active_connections',
      help: 'Number of active API connections',
      registers: [this.registry],
    });
  }

  incrementRequests(): void {
    this.requestsCounter.inc();
  }

  setActiveConnections(value: number): void {
    this.activeConnectionsGauge.set(value);
  }

  registerMetricsEndpoint(app: INestApplication): void {
    app.getHttpAdapter().get('/metrics', async (_req: unknown, res: { setHeader: (name: string, value: string) => void; end: (body: string) => void }) => {
      const metrics = await this.registry.metrics();
      res.setHeader('Content-Type', this.registry.contentType);
      res.end(metrics);
    });
  }
}
