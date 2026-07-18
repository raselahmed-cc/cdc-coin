'use client';

import { useMemo, useState } from 'react';
import { initialNotifications, type NotificationItem } from '@/lib/mock-data';
import { cardClass, mutedTextClass, tileClass } from '@/lib/ui';

export function NotificationsPanel() {
  const [notifications, setNotifications] = useState<NotificationItem[]>(initialNotifications);
  const unreadCount = useMemo(() => notifications.filter((n) => !n.read).length, [notifications]);

  const markAllRead = () => setNotifications((current) => current.map((n) => ({ ...n, read: true })));
  const markRead = (id: string) =>
    setNotifications((current) => current.map((n) => (n.id === id ? { ...n, read: true } : n)));

  return (
    <div className={cardClass}>
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">
          Notifications
          {unreadCount > 0 ? (
            <span className="ml-2 rounded-full bg-cyan-500/10 px-2 py-0.5 text-xs font-semibold text-cyan-600 dark:text-cyan-400">
              {unreadCount} new
            </span>
          ) : null}
        </h2>
        <button
          onClick={markAllRead}
          disabled={unreadCount === 0}
          className="text-sm font-medium text-cyan-600 disabled:opacity-40 dark:text-cyan-400"
        >
          Mark all
        </button>
      </div>
      <div className="mt-4 space-y-3">
        {notifications.map((note) => (
          <button
            key={note.id}
            onClick={() => markRead(note.id)}
            className={`block w-full text-left ${tileClass} ${note.read ? '' : 'ring-1 ring-cyan-400/40'}`}
          >
            <div className="flex items-start justify-between gap-2">
              <p className="font-medium">{note.title}</p>
              {!note.read ? <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-cyan-400" /> : null}
            </div>
            <p className={`mt-1 text-sm ${mutedTextClass}`}>{note.detail}</p>
            <p className={`mt-1 text-xs ${mutedTextClass}`}>{note.time}</p>
          </button>
        ))}
      </div>
    </div>
  );
}
