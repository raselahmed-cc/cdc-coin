import { Controller, Get } from '@nestjs/common';
import { HealthCheck, HealthCheckService, MemoryHealthIndicator } from '@nestjs/terminus';
import { PrismaHealthIndicator } from './prisma-health.indicator';
import { RedisHealthIndicator } from './redis-health.indicator';

@Controller('health')
export class HealthController {
  constructor(
    private readonly health: HealthCheckService,
    private readonly memory: MemoryHealthIndicator,
    private readonly prismaHealth: PrismaHealthIndicator,
    private readonly redisHealth: RedisHealthIndicator,
  ) {}

  /** Overall status - useful for humans and dashboards. Not used for
   * orchestrator probes; see /live and /ready for those. */
  @Get()
  @HealthCheck()
  check(): Promise<unknown> {
    return this.health.check([
      () => this.memory.checkHeap('memory_heap', 150 * 1024 * 1024),
      () => this.prismaHealth.isHealthy('postgres'),
      () => this.redisHealth.isHealthy('redis'),
    ]);
  }

  /** Liveness: is the process itself alive and not deadlocked? No external
   * dependencies checked - a Postgres/Redis outage should NOT cause an
   * orchestrator to kill and restart a perfectly healthy API process. */
  @Get('live')
  @HealthCheck()
  live(): Promise<unknown> {
    return this.health.check([() => this.memory.checkHeap('memory_heap', 150 * 1024 * 1024)]);
  }

  /** Readiness: can this instance actually serve traffic right now? Used by
   * a load balancer / orchestrator to gate traffic during startup or a
   * downstream outage. */
  @Get('ready')
  @HealthCheck()
  ready(): Promise<unknown> {
    return this.health.check([
      () => this.prismaHealth.isHealthy('postgres'),
      () => this.redisHealth.isHealthy('redis'),
    ]);
  }
}
