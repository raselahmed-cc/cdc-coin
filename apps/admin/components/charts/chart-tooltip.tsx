'use client';

export interface TooltipState {
  x: number;
  y: number;
  title: string;
  rows: { label: string; value: string; color?: string }[];
}

export function ChartTooltip({ tooltip }: { tooltip: TooltipState | null }) {
  if (!tooltip) return null;

  return (
    <div
      className="pointer-events-none absolute z-10 min-w-[9rem] -translate-x-1/2 -translate-y-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-lg dark:border-white/10 dark:bg-slate-900"
      style={{ left: tooltip.x, top: tooltip.y - 10 }}
    >
      <p className="font-semibold text-slate-700 dark:text-slate-200">{tooltip.title}</p>
      <div className="mt-1 space-y-0.5">
        {tooltip.rows.map((row) => (
          <div key={row.label} className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
              {row.color ? <span className="h-2 w-2 rounded-full" style={{ backgroundColor: row.color }} /> : null}
              {row.label}
            </span>
            <span className="font-medium text-slate-700 dark:text-slate-200">{row.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
