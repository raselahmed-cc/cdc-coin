'use client';

import { useMemo, useState } from 'react';
import { RequirePermission } from '@/components/require-permission';
import { PageHeader } from '@/components/page-header';
import { cardClass, mutedTextClass, statusTone } from '@/lib/ui';
import { useCan } from '@/lib/rbac';
import { initialAdminNotifications, type AdminNotification } from '@/lib/mock/notifications';

const severityToStatus: Record<AdminNotification['severity'], string> = {
  Info: 'Active',
  Warning: 'Pending',
  Critical: 'Banned',
};

export default function NotificationsPage() {
  const canManage = useCan('notifications.manage');
  const [notifications, setNotifications] = useState<AdminNotification[]>(initialAdminNotifications);
  const [sent, setSent] = useState<string[]>([]);
  const [draft, setDraft] = useState('');

  const unread = useMemo(() => notifications.filter((n) => !n.read).length, [notifications]);

  const markRead = (id: string) => setNotifications((current) => current.map((n) => (n.id === id ? { ...n, read: true } : n)));
  const markAllRead = () => setNotifications((current) => current.map((n) => ({ ...n, read: true })));

  const send = () => {
    if (!draft.trim()) return;
    setSent((current) => [draft.trim(), ...current]);
    setDraft('');
  };

  return (
    <RequirePermission permission="notifications.view">
      <PageHeader
        title="Notifications"
        description={`${unread} unread system alerts.`}
        actions={
          <button onClick={markAllRead} disabled={unread === 0} className="rounded-full border border-slate-200 px-4 py-2 text-sm font-medium disabled:opacity-40 dark:border-white/10">
            Mark all read
          </button>
        }
      />

      <div className={`grid gap-6 ${canManage ? 'lg:grid-cols-[1.3fr_0.7fr]' : ''}`}>
        <div className={cardClass}>
          <h2 className="text-xl font-semibold">System alerts</h2>
          <div className="mt-4 space-y-3">
            {notifications.map((note) => (
              <button
                key={note.id}
                onClick={() => markRead(note.id)}
                className={`block w-full rounded-2xl border p-4 text-left border-slate-200 bg-slate-50 dark:border-white/10 dark:bg-slate-950/50 ${note.read ? '' : 'ring-1 ring-cyan-400/40'}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${statusTone(severityToStatus[note.severity])}`}>{note.severity}</span>
                    <p className="font-medium">{note.title}</p>
                  </div>
                  {!note.read ? <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-cyan-400" /> : null}
                </div>
                <p className={`mt-1 text-sm ${mutedTextClass}`}>{note.detail}</p>
                <p className={`mt-1 text-xs ${mutedTextClass}`}>{note.source} · {note.time}</p>
              </button>
            ))}
          </div>
        </div>

        {canManage ? (
          <div className={cardClass}>
            <h2 className="text-xl font-semibold">Broadcast notification</h2>
            <p className={`mt-1 text-sm ${mutedTextClass}`}>No backend queue exists yet - sends are recorded locally for this session.</p>
            <textarea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              rows={3}
              placeholder="Write an alert for the ops team..."
              className="mt-3 w-full rounded-2xl border border-slate-200 bg-slate-50 p-3 text-sm outline-none focus:border-cyan-400 dark:border-white/10 dark:bg-slate-950/50"
            />
            <button onClick={send} disabled={!draft.trim()} className="mt-2 rounded-full bg-cyan-500 px-4 py-2 text-sm font-semibold text-slate-950 disabled:opacity-40">
              Send
            </button>

            {sent.length > 0 ? (
              <div className="mt-4">
                <p className={`text-xs font-semibold uppercase tracking-wide ${mutedTextClass}`}>Recently sent</p>
                <div className="mt-2 space-y-2">
                  {sent.map((message, i) => (
                    <p key={i} className="rounded-xl border border-slate-200 p-2 text-sm dark:border-white/10">
                      {message}
                    </p>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
    </RequirePermission>
  );
}
