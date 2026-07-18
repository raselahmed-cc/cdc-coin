'use client';

import { useLiveSocket } from '@/lib/hooks/use-live-socket';

const labels: Record<string, string> = {
  connecting: 'Connecting…',
  live: 'Live',
  unauthenticated: 'Sign in required',
  offline: 'Offline',
};

const dotTones: Record<string, string> = {
  connecting: 'bg-amber-400 animate-pulse',
  live: 'bg-emerald-400 animate-pulse',
  unauthenticated: 'bg-slate-400',
  offline: 'bg-rose-500',
};

export function LiveStatusBadge() {
  const { status, latencyMs } = useLiveSocket();

  return (
    <div
      title="Realtime channel status (apps/api /events gateway)"
      className="flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-600 dark:border-white/10 dark:bg-slate-950/50 dark:text-slate-300"
    >
      <span className={`h-2 w-2 rounded-full ${dotTones[status]}`} />
      <span className="hidden sm:inline">{labels[status]}</span>
      {status === 'live' && latencyMs !== null ? <span className="text-slate-400 dark:text-slate-500">{latencyMs}ms</span> : null}
    </div>
  );
}
