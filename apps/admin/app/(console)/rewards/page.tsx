'use client';

import { RequirePermission } from '@/components/require-permission';
import { PageHeader } from '@/components/page-header';
import { DataTable, type DataTableColumn, type DataTableFilter } from '@/components/data-table';
import { LineChart } from '@/components/charts/line-chart';
import { StatCard } from '@/components/stat-card';
import { cardClass, statusTone, formatCurrency } from '@/lib/ui';
import { useCan } from '@/lib/rbac';
import { rewardDistributions, rewardStats, cumulativeRewardsSeries, type RewardDistribution } from '@/lib/mock/rewards';

const columns: DataTableColumn<RewardDistribution>[] = [
  { key: 'user', header: 'User', accessor: (r) => r.user },
  { key: 'pool', header: 'Pool', accessor: (r) => r.pool },
  { key: 'amount', header: 'Amount', accessor: (r) => r.amount, align: 'right', render: (r) => formatCurrency(r.amount) },
  {
    key: 'status',
    header: 'Status',
    accessor: (r) => r.status,
    render: (r) => <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${statusTone(r.status)}`}>{r.status}</span>,
  },
  { key: 'date', header: 'Date', accessor: (r) => r.date },
];

const filters: DataTableFilter<RewardDistribution>[] = [
  { key: 'status', label: 'Status', options: ['Distributed', 'Pending'], getValue: (r) => r.status },
];

export default function RewardsPage() {
  const canManage = useCan('rewards.manage');
  const series = cumulativeRewardsSeries(30);

  return (
    <RequirePermission permission="rewards.view">
      <PageHeader
        title="Rewards"
        description="Staking reward distributions."
        actions={canManage ? <button className="rounded-full bg-cyan-500/10 px-4 py-2 text-sm font-semibold text-cyan-600 dark:text-cyan-400">Trigger distribution</button> : undefined}
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Total distributed" value={formatCurrency(rewardStats.totalDistributed)} />
        <StatCard label="Pending" value={formatCurrency(rewardStats.pending)} />
        <StatCard label="Next distribution" value={rewardStats.nextDistribution} />
      </div>

      <div className={cardClass}>
        <h2 className="text-xl font-semibold">Cumulative rewards (30 days)</h2>
        <div className="mt-4">
          <LineChart labels={series.labels} series={[{ label: 'Cumulative rewards', data: series.values }]} formatValue={(v) => formatCurrency(v)} />
        </div>
      </div>

      <DataTable
        title="Distributions"
        columns={columns}
        data={rewardDistributions}
        rowKey={(r) => r.id}
        filters={filters}
        searchPlaceholder="Search user..."
        getSearchText={(r) => r.user}
        exportFilename="cdc-rewards"
      />
    </RequirePermission>
  );
}
