import { createSeededRandom, pick, randomFloat, randomInt } from './seed';
import { users } from './users';
import { stakingPools } from './staking';

export interface RewardDistribution {
  id: string;
  user: string;
  pool: string;
  amount: number;
  status: 'Distributed' | 'Pending';
  date: string;
}

function generateDistributions(count: number): RewardDistribution[] {
  const random = createSeededRandom(6006);
  return Array.from({ length: count }, (_, i) => ({
    id: `rwd-${6000 + i}`,
    user: pick(random, users).name,
    pool: pick(random, stakingPools).name,
    amount: randomFloat(random, 5, 3200, 2),
    status: random() < 0.15 ? 'Pending' : 'Distributed',
    date: `${randomInt(random, 0, 60)}d ago`,
  }));
}

export const rewardDistributions = generateDistributions(50);

export const rewardStats = {
  totalDistributed: rewardDistributions.filter((r) => r.status === 'Distributed').reduce((sum, r) => sum + r.amount, 0),
  pending: rewardDistributions.filter((r) => r.status === 'Pending').reduce((sum, r) => sum + r.amount, 0),
  nextDistribution: 'in 18 hours',
};

export function cumulativeRewardsSeries(days = 30): { labels: string[]; values: number[] } {
  const random = createSeededRandom(6600 + days);
  const labels: string[] = [];
  const values: number[] = [];
  let cumulative = 0;
  for (let i = days - 1; i >= 0; i--) {
    cumulative += randomFloat(random, 4000, 9500, 0);
    labels.push(`D-${i}`);
    values.push(Math.round(cumulative));
  }
  return { labels, values };
}
