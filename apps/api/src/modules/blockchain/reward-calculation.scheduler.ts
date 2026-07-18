import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { InjectQueue } from '@nestjs/bullmq';
import type { Queue } from 'bullmq';
import { PrismaService } from '../shared/prisma.service';
import { ChainProviderService } from './chain-provider.service';
import { DEFAULT_JOB_OPTIONS, QUEUE_NAMES } from './blockchain.constants';
import type { RewardCalculationJobPayload } from './processors/reward-calculation.processor';

/** Recalculates accrued (not-yet-claimed) staking rewards on a fixed
 * cadence, independent of on-chain events, so reward.amount stays close to
 * live even for stakers who haven't triggered a Staked/Unstaked event
 * recently. Event-triggered calculation (see EventIndexerProcessor) still
 * handles the immediate, precise updates. */
@Injectable()
export class RewardCalculationScheduler {
  private readonly logger = new Logger(RewardCalculationScheduler.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly chainProvider: ChainProviderService,
    @InjectQueue(QUEUE_NAMES.REWARD_CALCULATION) private readonly rewardQueue: Queue<RewardCalculationJobPayload>,
  ) {}

  @Cron(CronExpression.EVERY_10_MINUTES)
  async recalculateActiveStakes(): Promise<void> {
    if (!this.chainProvider.getStakingContract()) return;

    const activeStakes = await this.prisma.staking.findMany({
      where: { status: 'ACTIVE' },
      include: { wallet: true },
    });
    if (activeStakes.length === 0) return;

    this.logger.debug(`Scheduling reward recalculation for ${activeStakes.length} active stake(s).`);
    for (const stake of activeStakes) {
      await this.rewardQueue.add('calculate-reward', { address: stake.wallet.address }, DEFAULT_JOB_OPTIONS);
    }
  }
}
