'use client';

import { RequirePermission } from '@/components/require-permission';
import { PageHeader } from '@/components/page-header';
import { StatCard } from '@/components/stat-card';
import { LineChart } from '@/components/charts/line-chart';
import { StackedBarChart } from '@/components/charts/stacked-bar-chart';
import { SystemStatusPanel } from '@/components/system-status-panel';
import { cardClass, mutedTextClass, statusTone } from '@/lib/ui';
import { formatCompact, formatCurrency } from '@/lib/ui';
import { users } from '@/lib/mock/users';
import { transactions, dailyVolumeSeries } from '@/lib/mock/transactions';
import { stakingPools } from '@/lib/mock/staking';
import { treasuryAllocation, treasuryStats } from '@/lib/mock/treasury';
import { auditLogs } from '@/lib/mock/audit-logs';

export default function DashboardPage() {
  const volume = dailyVolumeSeries(14);
  const totalTvl = stakingPools.reduce((sum, p) => sum + p.tvl, 0);
  const activeUsers = users.filter((u) => u.status === 'Active').length;

  return (
    <RequirePermission permission="dashboard.view">
      <PageHeader title="Dashboard" description="Platform-wide overview across users, treasury, and activity." />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total users" value={formatCompact(users.length)} delta={`${activeUsers} active`} trend={[8200, 8260, 8310, 8390, 8420, 8480, 8550]} />
        <StatCard label="Total value staked" value={formatCurrency(totalTvl)} delta="+6.1% this week" trend={[5.2, 5.4, 5.6, 5.9, 6.2, 6.4, 6.55].map((v) => v * 1_000_000)} />
        <StatCard label="Treasury balance" value={formatCurrency(treasuryStats.total)} delta={`Runway ${treasuryStats.runwayMonths}mo`} trend={[29, 29.4, 29.1, 29.8, 30.2, 30.5, 30.9].map((v) => v * 1_000_000)} />
        <StatCard label="24h volume" value={formatCurrency(volume.values[volume.values.length - 1])} delta="vs yesterday" deltaPositive={volume.values.at(-1)! >= volume.values.at(-2)!} trend={volume.values.slice(-8)} />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.3fr_0.7fr]">
        <div className={cardClass}>
          <h2 className="text-xl font-semibold">Platform volume (14 days)</h2>
          <div className="mt-4">
            <LineChart labels={volume.labels} series={[{ label: 'Volume', data: volume.values }]} formatValue={(v) => formatCurrency(v)} />
          </div>
        </div>
        <div className={cardClass}>
          <h2 className="text-xl font-semibold">Treasury allocation</h2>
          <div className="mt-6">
            <StackedBarChart segments={treasuryAllocation} formatValue={(v) => formatCurrency(v)} />
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className={cardClass}>
          <h2 className="text-xl font-semibold">Recent transactions</h2>
          <div className="mt-4 space-y-2">
            {transactions.slice(0, 5).map((tx) => (
              <div key={tx.id} className="flex items-center justify-between border-b border-slate-100 py-2 text-sm last:border-0 dark:border-white/5">
                <div>
                  <p className="font-medium">{tx.type} · {tx.user}</p>
                  <p className={mutedTextClass}>{tx.time}</p>
                </div>
                <div className="text-right">
                  <p className="font-semibold">{formatCurrency(tx.amount)}</p>
                  <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${statusTone(tx.status)}`}>{tx.status}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className={cardClass}>
          <h2 className="text-xl font-semibold">Recent audit activity</h2>
          <div className="mt-4 space-y-2">
            {auditLogs.slice(0, 5).map((log) => (
              <div key={log.id} className="flex items-center justify-between border-b border-slate-100 py-2 text-sm last:border-0 dark:border-white/5">
                <div>
                  <p className="font-medium">{log.action}</p>
                  <p className={mutedTextClass}>{log.actor} · {log.timestamp}</p>
                </div>
                <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${statusTone(log.result)}`}>{log.result}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <SystemStatusPanel />
    </RequirePermission>
  );
}
