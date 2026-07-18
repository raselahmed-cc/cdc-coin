import { Logger } from '@nestjs/common';
import { InjectQueue, OnWorkerEvent, Processor, WorkerHost } from '@nestjs/bullmq';
import type { Job, Queue } from 'bullmq';
import { PrismaService } from '../../shared/prisma.service';
import { DEFAULT_JOB_OPTIONS, QUEUE_NAMES } from '../blockchain.constants';
import type { ChainEventJobPayload } from '../chain-event.types';
import type { WalletSyncJobPayload } from './wallet-sync.processor';
import type { TokenBalanceSyncJobPayload } from './token-balance-sync.processor';
import type { RewardCalculationJobPayload } from './reward-calculation.processor';
import type { NotificationDispatchJobPayload } from './notifications-dispatch.processor';

/** Indexes a raw chain log idempotently, then fans out to the sync/reward/
 * notification queues. Idempotency comes from two layers: the BullMQ jobId
 * (txHash-logIndex) prevents duplicate jobs, and the IndexedEvent unique
 * constraint + PROCESSED-status short-circuit prevents duplicate side
 * effects if a job is retried after partially succeeding. */
@Processor(QUEUE_NAMES.EVENT_INDEXING)
export class EventIndexerProcessor extends WorkerHost {
  private readonly logger = new Logger(EventIndexerProcessor.name);

  constructor(
    private readonly prisma: PrismaService,
    @InjectQueue(QUEUE_NAMES.WALLET_SYNC) private readonly walletSyncQueue: Queue<WalletSyncJobPayload>,
    @InjectQueue(QUEUE_NAMES.TOKEN_BALANCE_SYNC) private readonly tokenBalanceQueue: Queue<TokenBalanceSyncJobPayload>,
    @InjectQueue(QUEUE_NAMES.REWARD_CALCULATION) private readonly rewardQueue: Queue<RewardCalculationJobPayload>,
    @InjectQueue(QUEUE_NAMES.NOTIFICATIONS_DISPATCH) private readonly notificationsQueue: Queue<NotificationDispatchJobPayload>,
  ) {
    super();
  }

  async process(job: Job<ChainEventJobPayload>): Promise<void> {
    const payload = job.data;

    const existing = await this.prisma.indexedEvent.findUnique({
      where: { transactionHash_logIndex: { transactionHash: payload.transactionHash, logIndex: payload.logIndex } },
    });
    if (existing?.status === 'PROCESSED') {
      this.logger.debug(`Skipping already-processed event ${payload.transactionHash}#${payload.logIndex}`);
      return;
    }

    const record = await this.prisma.indexedEvent.upsert({
      where: { transactionHash_logIndex: { transactionHash: payload.transactionHash, logIndex: payload.logIndex } },
      update: { args: payload.args, status: 'PENDING', error: null },
      create: {
        network: payload.network,
        contractAddress: payload.contractAddress,
        eventName: payload.eventName,
        blockNumber: BigInt(payload.blockNumber),
        transactionHash: payload.transactionHash,
        logIndex: payload.logIndex,
        args: payload.args,
      },
    });

    try {
      await this.dispatch(payload);
      await this.prisma.indexedEvent.update({
        where: { id: record.id },
        data: { status: 'PROCESSED', processedAt: new Date() },
      });
    } catch (error) {
      await this.prisma.indexedEvent.update({
        where: { id: record.id },
        data: { status: 'FAILED', error: error instanceof Error ? error.message : String(error) },
      });
      throw error;
    }
  }

  private async dispatch(payload: ChainEventJobPayload): Promise<void> {
    switch (payload.eventName) {
      case 'Transfer': {
        const { from, to, value } = payload.args;
        for (const address of new Set([from, to])) {
          await this.walletSyncQueue.add('sync-wallet', { address }, DEFAULT_JOB_OPTIONS);
          await this.tokenBalanceQueue.add(
            'sync-token-balance',
            { address, tokenAddress: payload.contractAddress },
            DEFAULT_JOB_OPTIONS,
          );
        }
        await this.notificationsQueue.add(
          'dispatch-notification',
          {
            address: to,
            title: 'Tokens received',
            message: `Incoming transfer of ${value} raw units confirmed on-chain.`,
            notificationType: 'SUCCESS',
          },
          DEFAULT_JOB_OPTIONS,
        );
        break;
      }
      case 'Staked': {
        const { user } = payload.args;
        await this.rewardQueue.add('calculate-reward', { address: user }, DEFAULT_JOB_OPTIONS);
        await this.notificationsQueue.add(
          'dispatch-notification',
          { address: user, title: 'Stake confirmed', message: 'Your stake was confirmed on-chain.', notificationType: 'SUCCESS' },
          DEFAULT_JOB_OPTIONS,
        );
        break;
      }
      case 'Unstaked': {
        const { user, reward } = payload.args;
        await this.rewardQueue.add('calculate-reward', { address: user, finalize: true, rewardOverride: reward }, DEFAULT_JOB_OPTIONS);
        await this.notificationsQueue.add(
          'dispatch-notification',
          {
            address: user,
            title: 'Unstake confirmed',
            message: `Your stake was withdrawn and a reward of ${reward} raw units was paid out.`,
            notificationType: 'SUCCESS',
          },
          DEFAULT_JOB_OPTIONS,
        );
        break;
      }
      default:
        this.logger.debug(`No handler for event ${payload.eventName}, indexed only.`);
    }
  }

  @OnWorkerEvent('failed')
  onFailed(job: Job<ChainEventJobPayload>, error: Error): void {
    this.logger.error(
      `Event indexing job ${job.id} failed (attempt ${job.attemptsMade}/${job.opts.attempts}): ${error.message}`,
    );
  }
}
