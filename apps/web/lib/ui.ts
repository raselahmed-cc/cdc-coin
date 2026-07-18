export const cardClass =
  'rounded-[1.5rem] border border-slate-200 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-slate-900/80';

export const tileClass =
  'rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-white/10 dark:bg-slate-950/50';

export const mutedTextClass = 'text-slate-500 dark:text-slate-400';

export function statusTone(status: string): string {
  switch (status) {
    case 'Completed':
    case 'Live':
    case 'Claimable':
      return 'bg-emerald-400/10 text-emerald-600 dark:text-emerald-400';
    case 'Processing':
    case 'Filling':
    case 'Locked':
      return 'bg-amber-400/10 text-amber-600 dark:text-amber-400';
    case 'Failed':
    case 'Closed':
      return 'bg-rose-400/10 text-rose-600 dark:text-rose-400';
    default:
      return 'bg-cyan-400/10 text-cyan-600 dark:text-cyan-400';
  }
}
