import type { JobsOptions } from 'bullmq';

export const QUEUE_NAMES = {
  EVENT_INDEXING: 'blockchain-event-indexing',
  WALLET_SYNC: 'blockchain-wallet-sync',
  TOKEN_BALANCE_SYNC: 'blockchain-token-balance-sync',
  REWARD_CALCULATION: 'blockchain-reward-calculation',
  NOTIFICATIONS_DISPATCH: 'blockchain-notifications-dispatch',
} as const;

/** Retry handling: exponential backoff, 5 attempts, failed jobs kept for inspection. */
export const DEFAULT_JOB_OPTIONS: JobsOptions = {
  attempts: 5,
  backoff: { type: 'exponential', delay: 3000 },
  removeOnComplete: { age: 3600, count: 500 },
  removeOnFail: { age: 86400 },
};

/** Only the functions/events the indexer actually needs - not the full ABI. */
export const ERC20_ABI = [
  'event Transfer(address indexed from, address indexed to, uint256 value)',
  'function balanceOf(address account) view returns (uint256)',
  'function decimals() view returns (uint8)',
  'function symbol() view returns (string)',
];

export const STAKING_ABI = [
  'event Staked(address indexed user, uint256 amount)',
  'event Unstaked(address indexed user, uint256 amount, uint256 reward)',
  'function pendingReward(address user) view returns (uint256)',
  'function stakes(address user) view returns (uint256 amount, uint256 startTime, bool active)',
];

export interface BlockchainEnv {
  rpcUrl: string | null;
  network: string;
  tokenAddress: string | null;
  stakingAddress: string | null;
  pollingIntervalMs: number;
  catchUpBlockRange: number;
}

export function loadBlockchainEnv(): BlockchainEnv {
  return {
    rpcUrl: process.env.CHAIN_RPC_URL || null,
    network: process.env.CHAIN_NETWORK ?? 'local',
    tokenAddress: process.env.CDC_TOKEN_ADDRESS || null,
    stakingAddress: process.env.STAKING_CONTRACT_ADDRESS || null,
    pollingIntervalMs: Number(process.env.CHAIN_POLLING_INTERVAL_MS ?? 4000),
    catchUpBlockRange: Number(process.env.CHAIN_CATCH_UP_BLOCK_RANGE ?? 2000),
  };
}
