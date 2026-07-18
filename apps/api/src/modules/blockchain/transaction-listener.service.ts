import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import type { Queue } from 'bullmq';
import type { Contract, EventLog, Log } from 'ethers';
import { ChainProviderService } from './chain-provider.service';
import { ChainSyncStateService } from './chain-sync-state.service';
import { DEFAULT_JOB_OPTIONS, QUEUE_NAMES } from './blockchain.constants';
import type { ChainEventJobPayload } from './chain-event.types';

function stringifyArg(value: unknown): string {
  if (typeof value === 'bigint') return value.toString();
  if (Array.isArray(value)) return value.map(stringifyArg).join(',');
  return String(value);
}

function isEventLog(log: Log | EventLog): log is EventLog {
  return 'args' in log && 'fragment' in log;
}

@Injectable()
export class TransactionListenerService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(TransactionListenerService.name);
  private readonly boundHandlers: Array<{ contract: Contract; eventName: string; handler: (...args: unknown[]) => void }> = [];

  constructor(
    private readonly chainProvider: ChainProviderService,
    private readonly syncState: ChainSyncStateService,
    @InjectQueue(QUEUE_NAMES.EVENT_INDEXING) private readonly indexingQueue: Queue<ChainEventJobPayload>,
  ) {}

  async onModuleInit(): Promise<void> {
    await this.chainProvider.verifyConnection();
    const status = this.chainProvider.getStatus();

    if (!status.rpcConfigured) {
      this.logger.log('CHAIN_RPC_URL not set - blockchain transaction listener disabled.');
      return;
    }
    if (status.status !== 'connected') {
      this.logger.warn(`Blockchain provider not reachable (${status.error}) - listener will not start. It can be retried on next boot.`);
      return;
    }

    // Catch-up and live subscription fail independently: a DB hiccup during
    // the historical backfill (which persists sync-state) shouldn't also
    // prevent real-time event capture from starting.
    try {
      await this.catchUp();
    } catch (error) {
      this.logger.warn(
        `Blockchain catch-up scan failed (${error instanceof Error ? error.message : error}). ` +
          'It will retry from the last confirmed block on next boot.',
      );
    }

    try {
      await this.subscribeLive();
    } catch (error) {
      this.logger.warn(`Blockchain live subscription failed to start (${error instanceof Error ? error.message : error}).`);
    }
  }

  onModuleDestroy(): void {
    for (const { contract, eventName, handler } of this.boundHandlers) {
      contract.off(eventName, handler);
    }
  }

  /** Scans historical blocks in bounded chunks since the last processed
   * block, so a restart resumes instead of missing events or re-scanning
   * from genesis. */
  private async catchUp(): Promise<void> {
    const provider = this.chainProvider.getProvider();
    if (!provider) return;

    const { network, catchUpBlockRange } = this.chainProvider.env;
    const currentBlock = BigInt(await provider.getBlockNumber());
    const lastProcessed = await this.syncState.getLastProcessedBlock(network);
    let fromBlock = lastProcessed !== null ? lastProcessed + 1n : currentBlock - BigInt(catchUpBlockRange);
    if (fromBlock < 0n) fromBlock = 0n;

    if (fromBlock > currentBlock) {
      await this.syncState.setLastProcessedBlock(network, currentBlock);
      return;
    }

    this.logger.log(`Catching up blockchain events from block ${fromBlock} to ${currentBlock}`);

    const chunk = 2000n;
    for (let start = fromBlock; start <= currentBlock; start += chunk) {
      const end = start + chunk - 1n > currentBlock ? currentBlock : start + chunk - 1n;
      await this.scanRange(start, end);
      await this.syncState.setLastProcessedBlock(network, end);
    }
  }

  private async scanRange(fromBlock: bigint, toBlock: bigint): Promise<void> {
    const token = this.chainProvider.getTokenContract();
    const staking = this.chainProvider.getStakingContract();

    for (const contract of [token, staking]) {
      if (!contract) continue;
      const logs = await contract.queryFilter('*', fromBlock, toBlock);
      for (const log of logs) {
        if (isEventLog(log)) await this.enqueueLog(contract, log);
      }
    }
  }

  private async subscribeLive(): Promise<void> {
    const token = this.chainProvider.getTokenContract();
    const staking = this.chainProvider.getStakingContract();
    const { network } = this.chainProvider.env;

    for (const contract of [token, staking]) {
      if (!contract) continue;
      const handler = (...args: unknown[]) => {
        const event = args[args.length - 1] as { log: EventLog };
        void this.enqueueLog(contract, event.log).catch((error) =>
          this.logger.error(`Failed to enqueue live event: ${error instanceof Error ? error.message : error}`),
        );
      };
      await contract.on('*', handler);
      this.boundHandlers.push({ contract, eventName: '*', handler });
    }

    this.logger.log(`Blockchain transaction listener subscribed on network "${network}".`);
  }

  private async enqueueLog(contract: Contract, log: EventLog): Promise<void> {
    const inputs = log.fragment?.inputs ?? [];
    const args: Record<string, string> = {};
    inputs.forEach((input, i) => {
      args[input.name || `arg${i}`] = stringifyArg(log.args[i]);
    });

    const payload: ChainEventJobPayload = {
      network: this.chainProvider.env.network,
      contractAddress: (await contract.getAddress()).toLowerCase(),
      eventName: log.fragment?.name ?? log.eventName ?? 'unknown',
      blockNumber: log.blockNumber.toString(),
      transactionHash: log.transactionHash,
      logIndex: log.index,
      args,
    };

    await this.indexingQueue.add('index-event', payload, {
      ...DEFAULT_JOB_OPTIONS,
      jobId: `${payload.transactionHash}-${payload.logIndex}`,
    });
  }
}
