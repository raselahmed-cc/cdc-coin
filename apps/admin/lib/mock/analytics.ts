import { createSeededRandom, randomFloat } from './seed';

export type Period = '7d' | '30d' | '90d';

export const PERIOD_DAYS: Record<Period, number> = { '7d': 7, '30d': 30, '90d': 90 };

export function userGrowthSeries(period: Period): { labels: string[]; values: number[] } {
  const days = PERIOD_DAYS[period];
  const random = createSeededRandom(7001 + days);
  const labels: string[] = [];
  const values: number[] = [];
  let total = 8200;
  for (let i = days - 1; i >= 0; i--) {
    total += randomFloat(random, 8, 60, 0);
    labels.push(`D-${i}`);
    values.push(Math.round(total));
  }
  return { labels, values };
}

export function revenueSeries(period: Period): { labels: string[]; values: number[] } {
  const days = PERIOD_DAYS[period];
  const random = createSeededRandom(7002 + days);
  const labels: string[] = [];
  const values: number[] = [];
  for (let i = days - 1; i >= 0; i--) {
    labels.push(`D-${i}`);
    values.push(Math.round(randomFloat(random, 12000, 48000, 0)));
  }
  return { labels, values };
}

export const volumeByAsset = [
  { label: 'CDC', value: 4_200_000 },
  { label: 'USDC', value: 2_850_000 },
  { label: 'ETH', value: 1_640_000 },
  { label: 'Other', value: 410_000 },
];

export function retentionSeries(): { labels: string[]; values: number[] } {
  return {
    labels: ['Week 1', 'Week 2', 'Week 3', 'Week 4', 'Week 5', 'Week 6'],
    values: [100, 68, 54, 47, 41, 38],
  };
}

export const analyticsStats = {
  activeUsers30d: 6240,
  conversionRate: '4.8%',
  avgSessionMinutes: 11.3,
  churnRate: '2.1%',
};
