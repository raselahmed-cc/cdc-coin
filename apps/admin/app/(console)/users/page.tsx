'use client';

import { RequirePermission } from '@/components/require-permission';
import { PageHeader } from '@/components/page-header';
import { DataTable, type DataTableColumn, type DataTableFilter } from '@/components/data-table';
import { statusTone, formatCurrency } from '@/lib/ui';
import { useCan } from '@/lib/rbac';
import { users, type AdminUser } from '@/lib/mock/users';

const columns: DataTableColumn<AdminUser>[] = [
  { key: 'name', header: 'Name', accessor: (u) => u.name },
  { key: 'email', header: 'Email', accessor: (u) => u.email },
  { key: 'tier', header: 'Tier', accessor: (u) => u.tier },
  {
    key: 'kycStatus',
    header: 'KYC',
    accessor: (u) => u.kycStatus,
    render: (u) => <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${statusTone(u.kycStatus)}`}>{u.kycStatus}</span>,
  },
  {
    key: 'status',
    header: 'Status',
    accessor: (u) => u.status,
    render: (u) => <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${statusTone(u.status)}`}>{u.status}</span>,
  },
  { key: 'balance', header: 'Balance', accessor: (u) => u.balance, align: 'right', render: (u) => formatCurrency(u.balance) },
  { key: 'country', header: 'Country', accessor: (u) => u.country },
  { key: 'joined', header: 'Joined', accessor: (u) => u.joined },
];

const filters: DataTableFilter<AdminUser>[] = [
  { key: 'tier', label: 'Tier', options: ['Standard', 'VIP', 'Institutional'], getValue: (u) => u.tier },
  { key: 'status', label: 'Status', options: ['Active', 'Suspended', 'Banned'], getValue: (u) => u.status },
  { key: 'kycStatus', label: 'KYC', options: ['Verified', 'Pending', 'Rejected'], getValue: (u) => u.kycStatus },
];

export default function UsersPage() {
  const canManage = useCan('users.manage');

  return (
    <RequirePermission permission="users.view">
      <PageHeader title="Users" description={`${users.length} registered accounts across all tiers.`} />
      <DataTable
        title="All users"
        columns={columns}
        data={users}
        rowKey={(u) => u.id}
        filters={filters}
        searchPlaceholder="Search name or email..."
        getSearchText={(u) => `${u.name} ${u.email}`}
        exportFilename="cdc-users"
        renderActions={
          canManage
            ? (u) => (
                <div className="flex gap-2">
                  <button className="rounded-full border border-slate-200 px-3 py-1 text-xs font-medium dark:border-white/10">Edit</button>
                  <button className="rounded-full border border-rose-300 px-3 py-1 text-xs font-medium text-rose-500 dark:border-rose-500/30">
                    {u.status === 'Suspended' ? 'Reinstate' : 'Suspend'}
                  </button>
                </div>
              )
            : undefined
        }
      />
    </RequirePermission>
  );
}
