'use client';

import { RequirePermission } from '@/components/require-permission';
import { PageHeader } from '@/components/page-header';
import { DataTable, type DataTableColumn, type DataTableFilter } from '@/components/data-table';
import { BarChart } from '@/components/charts/bar-chart';
import { StatCard } from '@/components/stat-card';
import { cardClass, mutedTextClass, statusTone, formatCurrency } from '@/lib/ui';
import { useCan } from '@/lib/rbac';
import { stakingPools, stakers, type Staker } from '@/lib/mock/staking';

const columns: DataTableColumn<Staker>[] = [
  { key: 'user', header: 'User', accessor: (s) => s.user },
  { key: 'pool', header: 'Pool', accessor: (s) => s.pool },
  { key: 'amount', header: 'Amount', accessor: (s) => s.amount, align: 'right', render: (s) => formatCurrency(s.amount) },
  { key: 'since', header: 'Since', accessor: (s) => s.since },
  {
    key: 'status',
    header: 'Status',
    accessor: (s) => s.status,
    render: (s) => <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${statusTone(s.status)}`}>{s.status}</span>,
  },
];

const filters: DataTableFilter<Staker>[] = [
  { key: 'pool', label: 'Pool', options: stakingPools.map((p) => p.name), getValue: (s) => s.pool },
  { key: 'status', label: 'Status', options: ['Active', 'Unstaking'], getValue: (s) => s.status },
];

export default function StakingPage() {
  const canManage = useCan('staking.manage');
  const totalStaked = stakingPools.reduce((sum, p) => sum + p.tvl, 0);
  const avgApy = stakingPools.reduce((sum, p) => sum + p.apy, 0) / stakingPools.length;

  return (
    <RequirePermission permission="staking.view">
      <PageHeader title="Staking" description="Pools, APY, and active stakers." />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Total value staked" value={formatCurrency(totalStaked)} />
        <StatCard label="Average APY" value={`${avgApy.toFixed(1)}%`} />
        <StatCard label="Active stakers" value={String(stakers.filter((s) => s.status === 'Active').length)} />
      </div>

      <div className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
        <div className={cardClass}>
          <h2 className="text-xl font-semibold">APY by pool</h2>
          <div className="mt-4">
            <BarChart labels={stakingPools.map((p) => p.name)} values={stakingPools.map((p) => p.apy)} formatValue={(v) => `${v}%`} colorIndex={4} />
          </div>
        </div>
        <div className={cardClass}>
          <h2 className="text-xl font-semibold">Pools</h2>
          <div className="mt-4 space-y-3">
            {stakingPools.map((pool) => (
              <div key={pool.id} className="flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-white/10 dark:bg-slate-950/50">
                <div>
                  <p className="font-medium">{pool.name}</p>
                  <p className={`text-sm ${mutedTextClass}`}>APY {pool.apy}% · TVL {formatCurrency(pool.tvl)}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${statusTone(pool.status)}`}>{pool.status}</span>
                  {canManage ? <button className="rounded-full border border-slate-200 px-3 py-1 text-xs font-medium dark:border-white/10">Manage</button> : null}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <DataTable
        title="Stakers"
        columns={columns}
        data={stakers}
        rowKey={(s) => s.id}
        filters={filters}
        searchPlaceholder="Search user..."
        getSearchText={(s) => s.user}
        exportFilename="cdc-stakers"
      />
    </RequirePermission>
  );
}
