'use client';

import { RequirePermission } from '@/components/require-permission';
import { PageHeader } from '@/components/page-header';
import { DataTable, type DataTableColumn, type DataTableFilter } from '@/components/data-table';
import { BarChart } from '@/components/charts/bar-chart';
import { cardClass } from '@/lib/ui';
import { statusTone, formatCurrency } from '@/lib/ui';
import { useCan } from '@/lib/rbac';
import { transactions, dailyVolumeSeries, type AdminTransaction } from '@/lib/mock/transactions';

const columns: DataTableColumn<AdminTransaction>[] = [
  { key: 'id', header: 'ID', accessor: (t) => t.id },
  { key: 'hash', header: 'Hash', accessor: (t) => t.hash, render: (t) => <code className="text-xs">{t.hash}</code> },
  { key: 'type', header: 'Type', accessor: (t) => t.type },
  { key: 'user', header: 'User', accessor: (t) => t.user },
  { key: 'amount', header: 'Amount', accessor: (t) => t.amount, align: 'right', render: (t) => `${formatCurrency(t.amount)} ${t.asset}` },
  {
    key: 'status',
    header: 'Status',
    accessor: (t) => t.status,
    render: (t) => <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${statusTone(t.status)}`}>{t.status}</span>,
  },
  { key: 'time', header: 'Time', accessor: (t) => t.time },
];

const filters: DataTableFilter<AdminTransaction>[] = [
  { key: 'type', label: 'Type', options: ['Deposit', 'Withdraw', 'Transfer', 'Stake', 'Unstake', 'Reward'], getValue: (t) => t.type },
  { key: 'status', label: 'Status', options: ['Completed', 'Pending', 'Failed'], getValue: (t) => t.status },
  { key: 'asset', label: 'Asset', options: ['CDC', 'USDC', 'ETH'], getValue: (t) => t.asset },
];

export default function TransactionsPage() {
  const volume = dailyVolumeSeries(14);
  const canExport = useCan('transactions.export');

  return (
    <RequirePermission permission="transactions.view">
      <PageHeader title="Transactions" description={`${transactions.length} transactions across deposits, withdrawals, staking, and rewards.`} />

      <div className={cardClass}>
        <h2 className="text-xl font-semibold">Daily volume (14 days)</h2>
        <div className="mt-4">
          <BarChart labels={volume.labels} values={volume.values} formatValue={(v) => formatCurrency(v)} />
        </div>
      </div>

      <DataTable
        title="All transactions"
        columns={columns}
        data={transactions}
        rowKey={(t) => t.id}
        filters={filters}
        searchPlaceholder="Search user or hash..."
        getSearchText={(t) => `${t.user} ${t.hash} ${t.id}`}
        exportFilename="cdc-transactions"
        canExport={canExport}
      />
    </RequirePermission>
  );
}
