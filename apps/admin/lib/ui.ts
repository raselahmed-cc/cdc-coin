export const cardClass =
  'rounded-[1.5rem] border border-slate-200 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-slate-900/80';

export const tileClass =
  'rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-white/10 dark:bg-slate-950/50';

export const mutedTextClass = 'text-slate-500 dark:text-slate-400';

const GOOD = new Set(['Completed', 'Live', 'Claimable', 'Active', 'Approved', 'Resolved', 'Published', 'Success', 'Verified', 'Good']);
const WARNING = new Set(['Processing', 'Filling', 'Locked', 'Pending', 'Scheduled', 'Draft', 'Warning', 'Review']);
const CRITICAL = new Set(['Failed', 'Closed', 'Suspended', 'Banned', 'Frozen', 'Rejected', 'Critical', 'Error']);

export function statusTone(status: string): string {
  if (GOOD.has(status)) return 'bg-emerald-400/10 text-emerald-600 dark:text-emerald-400';
  if (WARNING.has(status)) return 'bg-amber-400/10 text-amber-600 dark:text-amber-400';
  if (CRITICAL.has(status)) return 'bg-rose-400/10 text-rose-600 dark:text-rose-400';
  return 'bg-cyan-400/10 text-cyan-600 dark:text-cyan-400';
}

export function formatCurrency(value: number): string {
  if (Math.abs(value) >= 1_000_000) return `$${(value / 1_000_000).toFixed(2)}M`;
  if (Math.abs(value) >= 1_000) return `$${(value / 1_000).toFixed(1)}K`;
  return `$${value.toFixed(2)}`;
}

export function formatCompact(value: number): string {
  return new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 }).format(value);
}
