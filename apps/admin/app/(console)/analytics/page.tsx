'use client';

import { useState } from 'react';
import { RequirePermission } from '@/components/require-permission';
import { PageHeader } from '@/components/page-header';
import { StatCard } from '@/components/stat-card';
import { LineChart } from '@/components/charts/line-chart';
import { BarChart } from '@/components/charts/bar-chart';
import { StackedBarChart } from '@/components/charts/stacked-bar-chart';
import { cardClass, formatCurrency, formatCompact } from '@/lib/ui';
import { analyticsStats, revenueSeries, retentionSeries, userGrowthSeries, volumeByAsset, type Period } from '@/lib/mock/analytics';

const PERIODS: { value: Period; label: string }[] = [
  { value: '7d', label: '7D' },
  { value: '30d', label: '30D' },
  { value: '90d', label: '90D' },
];

export default function AnalyticsPage() {
  const [period, setPeriod] = useState<Period>('30d');
  const growth = userGrowthSeries(period);
  const revenue = revenueSeries(period);
  const retention = retentionSeries();

  return (
    <RequirePermission permission="analytics.view">
      <PageHeader
        title="Analytics"
        description="Growth, revenue, and engagement across the platform."
        actions={
          <div className="flex rounded-full border border-slate-200 p-1 dark:border-white/10">
            {PERIODS.map((p) => (
              <button
                key={p.value}
                onClick={() => setPeriod(p.value)}
                className={`rounded-full px-3 py-1 text-sm font-medium transition ${
                  period === p.value ? 'bg-cyan-500 text-slate-950' : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Active users (30d)" value={formatCompact(analyticsStats.activeUsers30d)} />
        <StatCard label="Conversion rate" value={analyticsStats.conversionRate} />
        <StatCard label="Avg. session" value={`${analyticsStats.avgSessionMinutes}m`} />
        <StatCard label="Churn rate" value={analyticsStats.churnRate} deltaPositive={false} />
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <div className={cardClass}>
          <h2 className="text-xl font-semibold">User growth</h2>
          <div className="mt-4">
            <LineChart labels={growth.labels} series={[{ label: 'Total users', data: growth.values }]} formatValue={(v) => formatCompact(v)} />
          </div>
        </div>
        <div className={cardClass}>
          <h2 className="text-xl font-semibold">Revenue</h2>
          <div className="mt-4">
            <BarChart labels={revenue.labels} values={revenue.values} formatValue={(v) => formatCurrency(v)} colorIndex={5} />
          </div>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <div className={cardClass}>
          <h2 className="text-xl font-semibold">Volume by asset</h2>
          <div className="mt-6">
            <StackedBarChart segments={volumeByAsset} formatValue={(v) => formatCurrency(v)} />
          </div>
        </div>
        <div className={cardClass}>
          <h2 className="text-xl font-semibold">Retention cohort</h2>
          <div className="mt-4">
            <BarChart labels={retention.labels} values={retention.values} formatValue={(v) => `${v}%`} colorIndex={2} />
          </div>
        </div>
      </div>
    </RequirePermission>
  );
}
