import { Logger } from '@nestjs/common';
import { OnWorkerEvent, Processor, WorkerHost } from '@nestjs/bullmq';
import type { Job } from 'bullmq';
import { PrismaService } from '../../shared/prisma.service';
import { AppGateway } from '../../shared/websocket.gateway';
import { QUEUE_NAMES } from '../blockchain.constants';

export interface NotificationDispatchJobPayload {
  address: string;
  title: string;
  message: string;
  notificationType: 'INFO' | 'SUCCESS' | 'WARNING' | 'ERROR';
}

/** Automatic notifications: turns a confirmed on-chain event into a
 * Notification row (durable, visible on next login) and, if the user has a
 * live WebSocket connection, an immediate real-time push. */
@Processor(QUEUE_NAMES.NOTIFICATIONS_DISPATCH)
export class NotificationsDispatchProcessor extends WorkerHost {
  private readonly logger = new Logger(NotificationsDispatchProcessor.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly gateway: AppGateway,
  ) {
    super();
  }

  async process(job: Job<NotificationDispatchJobPayload>): Promise<void> {
    const address = job.data.address?.toLowerCase();
    if (!address) return;

    const wallet = await this.prisma.wallet.findFirst({ where: { address: { equals: address, mode: 'insensitive' } } });
    if (!wallet) {
      this.logger.debug(`No platform wallet for address ${address}, skipping notification.`);
      return;
    }

    const notification = await this.prisma.notification.create({
      data: {
        userId: wallet.userId,
        title: job.data.title,
        message: job.data.message,
        type: job.data.notificationType,
      },
    });

    this.gateway.notifyUser(wallet.userId, 'notification', notification);
  }

  @OnWorkerEvent('failed')
  onFailed(job: Job<NotificationDispatchJobPayload>, error: Error): void {
    this.logger.error(`Notification dispatch job ${job.id} failed (attempt ${job.attemptsMade}/${job.opts.attempts}): ${error.message}`);
  }
}
