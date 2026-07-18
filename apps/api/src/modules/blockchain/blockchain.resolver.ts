import { Query, Resolver } from '@nestjs/graphql';
import { ChainProviderService } from './chain-provider.service';

@Resolver()
export class BlockchainResolver {
  constructor(private readonly chainProvider: ChainProviderService) {}

  @Query(() => String, { name: 'chainHealth' })
  async chainHealth(): Promise<string> {
    await this.chainProvider.verifyConnection();
    const status = this.chainProvider.getStatus();
    if (!status.rpcConfigured) return 'Blockchain listener disabled (CHAIN_RPC_URL not set)';
    if (status.status === 'connected') return `Connected to ${status.network}`;
    return `Blockchain provider unreachable: ${status.error ?? 'unknown error'}`;
  }
}
