import { Logger } from '@nestjs/common';
import { OnWorkerEvent, Processor, WorkerHost } from '@nestjs/bullmq';
import type { Job } from 'bullmq';
import { Contract, formatUnits } from 'ethers';
import { PrismaService } from '../../shared/prisma.service';
import { ChainProviderService } from '../chain-provider.service';
import { ERC20_ABI, QUEUE_NAMES } from '../blockchain.constants';

export interface TokenBalanceSyncJobPayload {
  address: string;
  tokenAddress: string;
}

/** Refreshes a wallet's ERC20 balance for a specific token contract via
 * balanceOf(). Skips addresses with no matching platform wallet. */
@Processor(QUEUE_NAMES.TOKEN_BALANCE_SYNC)
export class TokenBalanceSyncProcessor extends WorkerHost {
  private readonly logger = new Logger(TokenBalanceSyncProcessor.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly chainProvider: ChainProviderService,
  ) {
    super();
  }

  async process(job: Job<TokenBalanceSyncJobPayload>): Promise<void> {
    const address = job.data.address?.toLowerCase();
    const tokenAddress = job.data.tokenAddress?.toLowerCase();
    if (!address || !tokenAddress) return;

    const wallet = await this.prisma.wallet.findFirst({ where: { address: { equals: address, mode: 'insensitive' } } });
    if (!wallet) {
      this.logger.debug(`No platform wallet for address ${address}, skipping token balance sync.`);
      return;
    }

    const provider = this.chainProvider.getProvider();
    if (!provider) return;

    const token = new Contract(tokenAddress, ERC20_ABI, provider);
    const [balanceRaw, decimals, symbol, blockNumber] = await Promise.all([
      token.balanceOf(address) as Promise<bigint>,
      token.decimals() as Promise<number>,
      token.symbol() as Promise<string>,
      provider.getBlockNumber(),
    ]);

    await this.prisma.tokenBalance.upsert({
      where: { walletId_tokenAddress: { walletId: wallet.id, tokenAddress } },
      update: { balance: formatUnits(balanceRaw, decimals), symbol, blockNumber: BigInt(blockNumber), syncedAt: new Date() },
      create: {
        walletId: wallet.id,
        tokenAddress,
        symbol,
        balance: formatUnits(balanceRaw, decimals),
        blockNumber: BigInt(blockNumber),
      },
    });
  }

  @OnWorkerEvent('failed')
  onFailed(job: Job<TokenBalanceSyncJobPayload>, error: Error): void {
    this.logger.error(`Token balance sync job ${job.id} failed (attempt ${job.attemptsMade}/${job.opts.attempts}): ${error.message}`);
  }
}
