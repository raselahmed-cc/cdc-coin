import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { WebSocketModule } from '../shared/websocket.module';
import { QUEUE_NAMES } from './blockchain.constants';
import { ChainProviderService } from './chain-provider.service';
import { ChainSyncStateService } from './chain-sync-state.service';
import { TransactionListenerService } from './transaction-listener.service';
import { BlockchainResolver } from './blockchain.resolver';
import { RewardCalculationScheduler } from './reward-calculation.scheduler';
import { EventIndexerProcessor } from './processors/event-indexer.processor';
import { WalletSyncProcessor } from './processors/wallet-sync.processor';
import { TokenBalanceSyncProcessor } from './processors/token-balance-sync.processor';
import { RewardCalculationProcessor } from './processors/reward-calculation.processor';
import { NotificationsDispatchProcessor } from './processors/notifications-dispatch.processor';

@Module({
  imports: [
    WebSocketModule,
    BullModule.registerQueue(
      { name: QUEUE_NAMES.EVENT_INDEXING },
      { name: QUEUE_NAMES.WALLET_SYNC },
      { name: QUEUE_NAMES.TOKEN_BALANCE_SYNC },
      { name: QUEUE_NAMES.REWARD_CALCULATION },
      { name: QUEUE_NAMES.NOTIFICATIONS_DISPATCH },
    ),
  ],
  providers: [
    ChainProviderService,
    ChainSyncStateService,
    TransactionListenerService,
    BlockchainResolver,
    RewardCalculationScheduler,
    EventIndexerProcessor,
    WalletSyncProcessor,
    TokenBalanceSyncProcessor,
    RewardCalculationProcessor,
    NotificationsDispatchProcessor,
  ],
  exports: [ChainProviderService],
})
export class BlockchainModule {}
