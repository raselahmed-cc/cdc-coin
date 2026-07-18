import { Logger } from '@nestjs/common';
import { OnWorkerEvent, Processor, WorkerHost } from '@nestjs/bullmq';
import type { Job } from 'bullmq';
import { formatUnits } from 'ethers';
import { PrismaService } from '../../shared/prisma.service';
import { ChainProviderService } from '../chain-provider.service';
import { QUEUE_NAMES } from '../blockchain.constants';

export interface RewardCalculationJobPayload {
  address: string;
  /** true when triggered by an on-chain Unstaked event - the stake is
   * already closed on-chain, so we finalize using the confirmed payout
   * rather than re-querying pendingReward (which would read back as 0). */
  finalize?: boolean;
  /** Raw (wei-like, 18 decimal) reward amount from the Unstaked event log,
   * used only when finalize is true. */
  rewardOverride?: string;
}

/** Computes staking rewards. Live accrual reads the contract's authoritative
 * pendingReward(address) view; finalization on unstake uses the exact
 * amount the contract already paid out. */
@Processor(QUEUE_NAMES.REWARD_CALCULATION)
export class RewardCalculationProcessor extends WorkerHost {
  private readonly logger = new Logger(RewardCalculationProcessor.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly chainProvider: ChainProviderService,
  ) {
    super();
  }

  async process(job: Job<RewardCalculationJobPayload>): Promise<void> {
    const address = job.data.address?.toLowerCase();
    if (!address) return;

    const wallet = await this.prisma.wallet.findFirst({ where: { address: { equals: address, mode: 'insensitive' } } });
    if (!wallet) {
      this.logger.debug(`No platform wallet for address ${address}, skipping reward calculation.`);
      return;
    }

    const staking = await this.prisma.staking.findFirst({
      where: { walletId: wallet.id, status: 'ACTIVE' },
      orderBy: { createdAt: 'desc' },
    });
    if (!staking) return;

    if (job.data.finalize) {
      const amount = job.data.rewardOverride ? formatUnits(BigInt(job.data.rewardOverride), 18) : '0';
      await this.prisma.$transaction([
        this.prisma.staking.update({ where: { id: staking.id }, data: { status: 'COMPLETED', endAt: new Date() } }),
        this.prisma.reward.create({
          data: { userId: wallet.userId, stakingId: staking.id, type: 'STAKING', amount, status: 'COMPLETED' },
        }),
      ]);
      return;
    }

    const stakingContract = this.chainProvider.getStakingContract();
    if (!stakingContract) return;

    const pending = (await stakingContract.pendingReward(address)) as bigint;
    const amount = formatUnits(pending, 18);

    const existingPending = await this.prisma.reward.findFirst({
      where: { stakingId: staking.id, status: 'PENDING', type: 'STAKING' },
    });

    if (existingPending) {
      await this.prisma.reward.update({ where: { id: existingPending.id }, data: { amount } });
    } else {
      await this.prisma.reward.create({
        data: { userId: wallet.userId, stakingId: staking.id, type: 'STAKING', amount, status: 'PENDING' },
      });
    }
  }

  @OnWorkerEvent('failed')
  onFailed(job: Job<RewardCalculationJobPayload>, error: Error): void {
    this.logger.error(`Reward calculation job ${job.id} failed (attempt ${job.attemptsMade}/${job.opts.attempts}): ${error.message}`);
  }
}
