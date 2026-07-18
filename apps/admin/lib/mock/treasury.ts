import { createSeededRandom, randomFloat } from './seed';

export interface TreasuryAccount {
  id: string;
  name: string;
  type: 'Operating' | 'Reserve' | 'Yield';
  asset: string;
  balance: number;
}

export const treasuryAccounts: TreasuryAccount[] = [
  { id: 'tr-1', name: 'Operating wallet', type: 'Operating', asset: 'USDC', balance: 4_820_000 },
  { id: 'tr-2', name: 'Cold reserve', type: 'Reserve', asset: 'CDC', balance: 18_400_000 },
  { id: 'tr-3', name: 'ETH reserve', type: 'Reserve', asset: 'ETH', balance: 2_150_000 },
  { id: 'tr-4', name: 'Yield vault - Aave', type: 'Yield', asset: 'USDC', balance: 3_060_000 },
  { id: 'tr-5', name: 'Yield vault - Lido', type: 'Yield', asset: 'ETH', balance: 1_980_000 },
  { id: 'tr-6', name: 'Insurance fund', type: 'Reserve', asset: 'USDC', balance: 2_400_000 },
];

export const treasuryAllocation = treasuryAccounts.map((account) => ({ label: account.name, value: account.balance }));

export function treasuryBalanceSeries(days = 30): { labels: string[]; values: number[] } {
  const random = createSeededRandom(4004);
  const labels: string[] = [];
  const values: number[] = [];
  let base = 30_000_000;
  for (let i = days - 1; i >= 0; i--) {
    base = Math.max(25_000_000, base + randomFloat(random, -400000, 520000, 0));
    labels.push(`D-${i}`);
    values.push(Math.round(base));
  }
  return { labels, values };
}

export const treasuryStats = {
  total: treasuryAccounts.reduce((sum, a) => sum + a.balance, 0),
  inflow24h: 612_400,
  outflow24h: 388_950,
  runwayMonths: 42,
};
