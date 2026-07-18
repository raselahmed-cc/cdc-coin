import { cardClass, mutedTextClass } from '@/lib/ui';
import { Sparkline } from './charts/sparkline';

interface StatCardProps {
  label: string;
  value: string;
  delta?: string;
  deltaPositive?: boolean;
  trend?: number[];
}

export function StatCard({ label, value, delta, deltaPositive = true, trend }: StatCardProps) {
  return (
    <div className={cardClass}>
      <p className={`text-sm ${mutedTextClass}`}>{label}</p>
      <div className="mt-2 flex items-end justify-between gap-3">
        <p className="text-2xl font-semibold">{value}</p>
        {trend ? <Sparkline data={trend} positive={deltaPositive} /> : null}
      </div>
      {delta ? (
        <p className={`mt-1 text-sm font-medium ${deltaPositive ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
          {delta}
        </p>
      ) : null}
    </div>
  );
}
