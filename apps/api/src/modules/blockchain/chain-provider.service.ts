import { Injectable, Logger } from '@nestjs/common';
import { Contract, JsonRpcProvider } from 'ethers';
import { ERC20_ABI, STAKING_ABI, loadBlockchainEnv, type BlockchainEnv } from './blockchain.constants';

export type ChainConnectionStatus = 'disabled' | 'connecting' | 'connected' | 'error';

@Injectable()
export class ChainProviderService {
  private readonly logger = new Logger(ChainProviderService.name);
  readonly env: BlockchainEnv = loadBlockchainEnv();

  private provider: JsonRpcProvider | null = null;
  private tokenContract: Contract | null = null;
  private stakingContract: Contract | null = null;
  private status: ChainConnectionStatus = 'disabled';
  private lastError: string | null = null;

  getProvider(): JsonRpcProvider | null {
    if (!this.env.rpcUrl) return null;
    if (!this.provider) {
      this.provider = new JsonRpcProvider(this.env.rpcUrl, undefined, { pollingInterval: this.env.pollingIntervalMs });
    }
    return this.provider;
  }

  getTokenContract(): Contract | null {
    const provider = this.getProvider();
    if (!provider || !this.env.tokenAddress) return null;
    if (!this.tokenContract) {
      this.tokenContract = new Contract(this.env.tokenAddress, ERC20_ABI, provider);
    }
    return this.tokenContract;
  }

  getStakingContract(): Contract | null {
    const provider = this.getProvider();
    if (!provider || !this.env.stakingAddress) return null;
    if (!this.stakingContract) {
      this.stakingContract = new Contract(this.env.stakingAddress, STAKING_ABI, provider);
    }
    return this.stakingContract;
  }

  async verifyConnection(): Promise<void> {
    const provider = this.getProvider();
    if (!provider) {
      this.status = 'disabled';
      return;
    }
    this.status = 'connecting';
    try {
      await provider.getBlockNumber();
      this.status = 'connected';
      this.lastError = null;
    } catch (error) {
      this.status = 'error';
      this.lastError = error instanceof Error ? error.message : String(error);
      this.logger.warn(`Chain provider unreachable: ${this.lastError}`);
    }
  }

  getStatus(): { status: ChainConnectionStatus; network: string; error: string | null; rpcConfigured: boolean } {
    return {
      status: this.status,
      network: this.env.network,
      error: this.lastError,
      rpcConfigured: Boolean(this.env.rpcUrl),
    };
  }
}
