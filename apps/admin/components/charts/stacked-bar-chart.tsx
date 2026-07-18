'use client';

import { useMemo, useState } from 'react';
import { seriesColor, CHART_CHROME } from '@/lib/chart-colors';
import { ChartTooltip, type TooltipState } from './chart-tooltip';
import { ChartLegend } from './chart-legend';

export interface StackedBarSegment {
  label: string;
  value: number;
}

interface StackedBarChartProps {
  segments: StackedBarSegment[];
  // eslint-disable-next-line no-unused-vars -- type-only signature; base rule doesn't parse TS call signatures
  formatValue?: (value: number) => string;
}

const WIDTH = 640;
const HEIGHT = 40;
const GAP = 2;

/** A single horizontal part-to-whole bar. Prefer this over a donut per the
 * dataviz skill's guidance (part-to-whole rides on the stacked bar chart). */
export function StackedBarChart({ segments, formatValue = (v) => v.toLocaleString() }: StackedBarChartProps) {
  const [tooltip, setTooltip] = useState<TooltipState | null>(null);
  const total = useMemo(() => segments.reduce((sum, s) => sum + s.value, 0), [segments]);

  let cursor = 0;
  const bars = segments.map((segment, i) => {
    const widthPx = total === 0 ? 0 : (segment.value / total) * WIDTH;
    const x = cursor;
    cursor += widthPx;
    return { ...segment, x, width: Math.max(widthPx - GAP, 0), color: seriesColor(i), share: total === 0 ? 0 : segment.value / total };
  });

  return (
    <div className="relative">
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} width="100%" height={HEIGHT} preserveAspectRatio="none" role="img" aria-label="Allocation breakdown">
        {bars.map((bar) => (
          <rect
            key={bar.label}
            x={bar.x}
            y={0}
            width={bar.width}
            height={HEIGHT}
            rx={4}
            fill={bar.color}
            onMouseEnter={(event) => {
              const rect = event.currentTarget.ownerSVGElement?.getBoundingClientRect();
              setTooltip({
                x: rect ? ((bar.x + bar.width / 2) / WIDTH) * rect.width : 0,
                y: 0,
                title: bar.label,
                rows: [
                  { label: 'Amount', value: formatValue(bar.value) },
                  { label: 'Share', value: `${(bar.share * 100).toFixed(1)}%` },
                ],
              });
            }}
            onMouseLeave={() => setTooltip(null)}
          />
        ))}
        {total === 0 ? (
          <text x={WIDTH / 2} y={HEIGHT / 2 + 4} textAnchor="middle" fontSize={11} fill={CHART_CHROME.textMuted}>
            No data
          </text>
        ) : null}
      </svg>
      <ChartTooltip tooltip={tooltip} />
      <ChartLegend items={bars.map((b) => ({ label: `${b.label} (${(b.share * 100).toFixed(0)}%)`, color: b.color }))} />
    </div>
  );
}
