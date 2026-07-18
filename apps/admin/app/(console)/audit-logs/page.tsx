'use client';

import { RequirePermission } from '@/components/require-permission';
import { PageHeader } from '@/components/page-header';
import { DataTable, type DataTableColumn, type DataTableFilter } from '@/components/data-table';
import { LiveStatusBadge } from '@/components/admin-shell/live-status-badge';
import { statusTone } from '@/lib/ui';
import { ROLE_LABELS } from '@/lib/rbac';
import { auditLogs, type AuditLogEntry } from '@/lib/mock/audit-logs';

const columns: DataTableColumn<AuditLogEntry>[] = [
  { key: 'timestamp', header: 'Time', accessor: (l) => l.timestamp },
  { key: 'actor', header: 'Actor', accessor: (l) => l.actor },
  { key: 'actorRole', header: 'Role', accessor: (l) => l.actorRole },
  { key: 'action', header: 'Action', accessor: (l) => l.action },
  { key: 'target', header: 'Target', accessor: (l) => l.target, render: (l) => <code className="text-xs">{l.target}</code> },
  { key: 'ip', header: 'IP', accessor: (l) => l.ip },
  {
    key: 'result',
    header: 'Result',
    accessor: (l) => l.result,
    render: (l) => <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${statusTone(l.result)}`}>{l.result}</span>,
  },
];

const filters: DataTableFilter<AuditLogEntry>[] = [
  { key: 'result', label: 'Result', options: ['Success', 'Failed'], getValue: (l) => l.result },
  { key: 'actorRole', label: 'Role', options: Object.values(ROLE_LABELS), getValue: (l) => l.actorRole },
];

export default function AuditLogsPage() {
  return (
    <RequirePermission permission="audit.view">
      <PageHeader
        title="Audit Logs"
        description={`${auditLogs.length} recorded actions across the platform.`}
        actions={<LiveStatusBadge />}
      />
      <DataTable
        title="Activity log"
        columns={columns}
        data={auditLogs}
        rowKey={(l) => l.id}
        filters={filters}
        searchPlaceholder="Search actor or action..."
        getSearchText={(l) => `${l.actor} ${l.action} ${l.target}`}
        exportFilename="cdc-audit-log"
        pageSize={12}
      />
    </RequirePermission>
  );
}
