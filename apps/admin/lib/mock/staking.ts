import { createSeededRandom, pick, randomFloat, randomInt } from './seed';
import { users } from './users';

export interface StakingPool {
  id: string;
  name: string;
  apy: number;
  tvl: number;
  status: 'Live' | 'Filling' | 'Closed';
}

export const stakingPools: StakingPool[] = [
  { id: 'pool-1', name: 'CDC Core', apy: 18.4, tvl: 1_800_000, status: 'Live' },
  { id: 'pool-2', name: 'Treasury Boost', apy: 12.2, tvl: 980_000, status: 'Live' },
  { id: 'pool-3', name: 'Genesis Vault', apy: 24.1, tvl: 3_200_000, status: 'Filling' },
  { id: 'pool-4', name: 'Stable Yield', apy: 7.8, tvl: 1_150_000, status: 'Live' },
  { id: 'pool-5', name: 'Legacy Pool', apy: 5.2, tvl: 420_000, status: 'Closed' },
];

export interface Staker {
  id: string;
  user: string;
  pool: string;
  amount: number;
  since: string;
  status: 'Active' | 'Unstaking';
}

function generateStakers(count: number): Staker[] {
  const random = createSeededRandom(5005);
  return Array.from({ length: count }, (_, i) => ({
    id: `stk-${5000 + i}`,
    user: pick(random, users).name,
    pool: pick(random, stakingPools).name,
    amount: randomFloat(random, 100, 90000, 2),
    since: `${randomInt(random, 2, 400)}d ago`,
    status: random() < 0.12 ? 'Unstaking' : 'Active',
  }));
}

export const stakers = generateStakers(40);
