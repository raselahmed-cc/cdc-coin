'use client';

import { RequirePermission } from '@/components/require-permission';
import { PageHeader } from '@/components/page-header';
import { DataTable, type DataTableColumn, type DataTableFilter } from '@/components/data-table';
import { statusTone, formatCurrency } from '@/lib/ui';
import { useCan } from '@/lib/rbac';
import { wallets, type AdminWallet } from '@/lib/mock/wallets';

const columns: DataTableColumn<AdminWallet>[] = [
  { key: 'address', header: 'Address', accessor: (w) => w.address, render: (w) => <code className="text-xs">{w.address}</code> },
  { key: 'owner', header: 'Owner', accessor: (w) => w.owner },
  { key: 'chain', header: 'Chain', accessor: (w) => w.chain },
  { key: 'balance', header: 'Balance', accessor: (w) => w.balance, align: 'right', render: (w) => formatCurrency(w.balance) },
  {
    key: 'riskScore',
    header: 'Risk',
    accessor: (w) => w.riskScore,
    render: (w) => <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${statusTone(w.riskScore === 'Low' ? 'Active' : w.riskScore === 'High' ? 'Banned' : 'Pending')}`}>{w.riskScore}</span>,
  },
  {
    key: 'status',
    header: 'Status',
    accessor: (w) => w.status,
    render: (w) => <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${statusTone(w.status)}`}>{w.status}</span>,
  },
  { key: 'lastActivity', header: 'Last activity', accessor: (w) => w.lastActivity },
];

const filters: DataTableFilter<AdminWallet>[] = [
  { key: 'chain', label: 'Chain', options: ['Ethereum', 'Polygon', 'BSC', 'Solana'], getValue: (w) => w.chain },
  { key: 'status', label: 'Status', options: ['Active', 'Frozen'], getValue: (w) => w.status },
  { key: 'riskScore', label: 'Risk', options: ['Low', 'Medium', 'High'], getValue: (w) => w.riskScore },
];

export default function WalletsPage() {
  const canManage = useCan('wallets.manage');

  return (
    <RequirePermission permission="wallets.view">
      <PageHeader title="Wallets" description={`${wallets.length} custodied wallets across supported chains.`} />
      <DataTable
        title="All wallets"
        columns={columns}
        data={wallets}
        rowKey={(w) => w.id}
        filters={filters}
        searchPlaceholder="Search address or owner..."
        getSearchText={(w) => `${w.address} ${w.owner}`}
        exportFilename="cdc-wallets"
        renderActions={
          canManage
            ? (w) => (
                <button className="rounded-full border border-slate-200 px-3 py-1 text-xs font-medium dark:border-white/10">
                  {w.status === 'Frozen' ? 'Unfreeze' : 'Freeze'}
                </button>
              )
            : undefined
        }
      />
    </RequirePermission>
  );
}
