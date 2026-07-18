import { createSeededRandom, pick, randomFloat, randomInt } from './seed';
import { users } from './users';

export interface AdminTransaction {
  id: string;
  hash: string;
  type: 'Deposit' | 'Withdraw' | 'Transfer' | 'Stake' | 'Unstake' | 'Reward';
  user: string;
  amount: number;
  asset: 'CDC' | 'USDC' | 'ETH';
  status: 'Completed' | 'Pending' | 'Failed';
  time: string;
}

const TYPES: AdminTransaction['type'][] = ['Deposit', 'Withdraw', 'Transfer', 'Stake', 'Unstake', 'Reward'];
const ASSETS: AdminTransaction['asset'][] = ['CDC', 'CDC', 'USDC', 'ETH'];
const STATUS: AdminTransaction['status'][] = ['Completed', 'Completed', 'Completed', 'Pending', 'Failed'];
const HEX = '0123456789abcdef';

function randomHash(random: () => number): string {
  let hash = '0x';
  for (let i = 0; i < 12; i++) hash += HEX[Math.floor(random() * HEX.length)];
  return `${hash}…`;
}

function generateTransactions(count: number): AdminTransaction[] {
  const random = createSeededRandom(3003);
  return Array.from({ length: count }, (_, i) => {
    const minutesAgo = randomInt(random, 1, 60 * 24 * 14);
    return {
      id: `tx-${3000 + i}`,
      hash: randomHash(random),
      type: pick(random, TYPES),
      user: pick(random, users).name,
      amount: randomFloat(random, 10, 42000, 2),
      asset: pick(random, ASSETS),
      status: pick(random, STATUS),
      time: minutesAgo < 60 ? `${minutesAgo}m ago` : `${Math.round(minutesAgo / 60)}h ago`,
    };
  });
}

export const transactions = generateTransactions(64);

export function dailyVolumeSeries(days: number): { labels: string[]; values: number[] } {
  const random = createSeededRandom(3300 + days);
  const labels: string[] = [];
  const values: number[] = [];
  let base = 180000;
  for (let i = days - 1; i >= 0; i--) {
    base = Math.max(40000, base + randomFloat(random, -25000, 30000, 0));
    labels.push(`D-${i}`);
    values.push(Math.round(base));
  }
  return { labels, values };
}
