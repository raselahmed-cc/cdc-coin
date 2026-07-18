/**
 * apps/api does not yet expose resolvers for portfolio, transaction, staking
 * or reward data (only *Health placeholder queries exist today - see
 * lib/graphql/queries.ts). This module is the single place holding that
 * placeholder data so the dashboard UI, layout and data-fetching hooks are
 * real and ready to swap in GraphQL queries once the backend grows them.
 */

export interface Balance {
  label: string;
  amount: string;
  change: string;
}

export const balances: Balance[] = [
  { label: 'Main wallet', amount: '$74,241', change: '+2.4%' },
  { label: 'Staked', amount: '$58,990', change: '+6.8%' },
  { label: 'Rewards', amount: '$12,340', change: '+14.1%' },
];

export const portfolioStats = [
  { label: 'Portfolio', value: '$184,230', accent: 'from-cyan-500/20 to-cyan-500/5' },
  { label: 'Daily volume', value: '$24,180', accent: 'from-fuchsia-500/20 to-fuchsia-500/5' },
  { label: 'Yield earned', value: '$5,280', accent: 'from-emerald-500/20 to-emerald-500/5' },
];

export interface Transaction {
  id: string;
  type: 'Deposit' | 'Withdraw' | 'Stake' | 'Unstake' | 'Reward';
  amount: string;
  time: string;
  status: 'Completed' | 'Processing' | 'Failed';
}

export const transactions: Transaction[] = [
  { id: 'tx-101', type: 'Deposit', amount: '+$5,000', time: '2m ago', status: 'Completed' },
  { id: 'tx-102', type: 'Stake', amount: '-$1,250', time: '23m ago', status: 'Processing' },
  { id: 'tx-103', type: 'Reward', amount: '+$320', time: '1h ago', status: 'Completed' },
  { id: 'tx-104', type: 'Withdraw', amount: '-$800', time: '5h ago', status: 'Completed' },
  { id: 'tx-105', type: 'Unstake', amount: '-$2,000', time: '1d ago', status: 'Failed' },
];

export interface StakingPool {
  name: string;
  apy: string;
  tvl: string;
  status: 'Live' | 'Filling' | 'Closed';
  staked: string;
}

export const stakingPools: StakingPool[] = [
  { name: 'CDC Core', apy: '18.4%', tvl: '$1.8M', status: 'Live', staked: '$42,000' },
  { name: 'Treasury Boost', apy: '12.2%', tvl: '$980K', status: 'Live', staked: '$16,990' },
  { name: 'Genesis Vault', apy: '24.1%', tvl: '$3.2M', status: 'Filling', staked: '$0' },
];

export interface RewardEntry {
  id: string;
  source: string;
  amount: string;
  status: 'Claimable' | 'Claimed' | 'Locked';
  unlocksAt?: string;
}

export const rewards: RewardEntry[] = [
  { id: 'rw-1', source: 'CDC Core staking', amount: '$186.42', status: 'Claimable' },
  { id: 'rw-2', source: 'Treasury Boost staking', amount: '$94.10', status: 'Claimable' },
  { id: 'rw-3', source: 'Referral bonus', amount: '$40.00', status: 'Locked', unlocksAt: 'in 3 days' },
  { id: 'rw-4', source: 'CDC Core staking', amount: '$210.55', status: 'Claimed' },
];

export interface NotificationItem {
  id: string;
  title: string;
  detail: string;
  time: string;
  read: boolean;
}

export const initialNotifications: NotificationItem[] = [
  { id: 'nt-1', title: 'Reward unlocked', detail: 'Your staking reward is ready to claim.', time: '3m ago', read: false },
  { id: 'nt-2', title: 'New transaction', detail: 'A transfer was confirmed on your wallet.', time: '25m ago', read: false },
  { id: 'nt-3', title: 'Security check', detail: 'A new device signed in to your account.', time: '2h ago', read: true },
];

export const profile = {
  name: 'Ava Chen',
  role: 'Institutional strategist',
  email: 'ava.chen@cdc-platform.io',
  joined: 'Member since Mar 2024',
};
