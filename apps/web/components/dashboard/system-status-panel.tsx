'use client';

import { useQuery } from '@apollo/client';
import { SYSTEM_STATUS_QUERY, type SystemStatusResult } from '@/lib/graphql/queries';
import { cardClass, mutedTextClass, tileClass } from '@/lib/ui';
import { LiveStatusBadge } from './live-status-badge';

export function SystemStatusPanel() {
  const { data, loading, error } = useQuery<SystemStatusResult>(SYSTEM_STATUS_QUERY, {
    pollInterval: 30000,
  });

  return (
    <div className={cardClass}>
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">System status</h2>
        <LiveStatusBadge />
      </div>
      <p className={`mt-1 text-sm ${mutedTextClass}`}>Live via GraphQL from apps/api at /graphql.</p>

      {error ? (
        <p className="mt-4 rounded-2xl border border-rose-400/30 bg-rose-400/10 p-4 text-sm text-rose-500">
          Could not reach the API ({error.message}). Is <code>npm run dev</code> running in apps/api?
        </p>
      ) : (
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {[
            { label: 'Auth service', value: data?.authHealth },
            { label: 'Users service', value: data?.usersHealth },
            { label: 'Notifications service', value: data?.notificationsHealth },
          ].map((item) => (
            <div key={item.label} className={tileClass}>
              <p className={`text-sm ${mutedTextClass}`}>{item.label}</p>
              <p className="mt-2 text-sm font-medium">
                {loading && !item.value ? 'Checking…' : (item.value ?? 'Unknown')}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
