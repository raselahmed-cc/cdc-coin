import { Logger } from '@nestjs/common';
import { OnWorkerEvent, Processor, WorkerHost } from '@nestjs/bullmq';
import type { Job } from 'bullmq';
import { formatEther } from 'ethers';
import { PrismaService } from '../../shared/prisma.service';
import { ChainProviderService } from '../chain-provider.service';
import { QUEUE_NAMES } from '../blockchain.constants';

export interface WalletSyncJobPayload {
  address: string;
}

/** Refreshes a wallet's native-coin balance from chain. Addresses that
 * aren't associated with a platform wallet are skipped silently - not every
 * address on a Transfer log belongs to a CDC user. */
@Processor(QUEUE_NAMES.WALLET_SYNC)
export class WalletSyncProcessor extends WorkerHost {
  private readonly logger = new Logger(WalletSyncProcessor.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly chainProvider: ChainProviderService,
  ) {
    super();
  }

  async process(job: Job<WalletSyncJobPayload>): Promise<void> {
    const address = job.data.address?.toLowerCase();
    if (!address) return;

    const wallet = await this.prisma.wallet.findFirst({ where: { address: { equals: address, mode: 'insensitive' } } });
    if (!wallet) {
      this.logger.debug(`No platform wallet for address ${address}, skipping wallet sync.`);
      return;
    }

    const provider = this.chainProvider.getProvider();
    if (!provider) return;

    const [balanceWei, blockNumber] = await Promise.all([provider.getBalance(address), provider.getBlockNumber()]);

    await this.prisma.wallet.update({
      where: { id: wallet.id },
      data: {
        nativeBalance: formatEther(balanceWei),
        lastSyncedAt: new Date(),
        lastSyncedBlock: BigInt(blockNumber),
      },
    });
  }

  @OnWorkerEvent('failed')
  onFailed(job: Job<WalletSyncJobPayload>, error: Error): void {
    this.logger.error(`Wallet sync job ${job.id} failed (attempt ${job.attemptsMade}/${job.opts.attempts}): ${error.message}`);
  }
}
