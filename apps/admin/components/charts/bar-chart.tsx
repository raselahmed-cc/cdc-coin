'use client';

import { useMemo, useState } from 'react';
import { seriesColor, CHART_CHROME } from '@/lib/chart-colors';
import { ChartTooltip, type TooltipState } from './chart-tooltip';

interface BarChartProps {
  labels: string[];
  values: number[];
  height?: number;
  // eslint-disable-next-line no-unused-vars -- type-only signature; base rule doesn't parse TS call signatures
  formatValue?: (value: number) => string;
  colorIndex?: number;
}

const WIDTH = 640;
const PAD_LEFT = 44;
const PAD_RIGHT = 12;
const PAD_TOP = 20;
const PAD_BOTTOM = 28;
const BAR_MAX_THICKNESS = 24;
const GAP = 2;

function niceMax(value: number): number {
  if (value <= 0) return 10;
  const magnitude = 10 ** Math.floor(Math.log10(value));
  const normalized = value / magnitude;
  const step = normalized <= 1 ? 1 : normalized <= 2 ? 2 : normalized <= 5 ? 5 : 10;
  return step * magnitude;
}

export function BarChart({ labels, values, height = 240, formatValue = (v) => v.toLocaleString(), colorIndex = 0 }: BarChartProps) {
  const [tooltip, setTooltip] = useState<TooltipState | null>(null);
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);

  const plotWidth = WIDTH - PAD_LEFT - PAD_RIGHT;
  const plotHeight = height - PAD_TOP - PAD_BOTTOM;
  const maxValue = useMemo(() => niceMax(Math.max(1, ...values)), [values]);
  const maxIndex = values.indexOf(Math.max(...values));

  const slot = plotWidth / values.length;
  const barWidth = Math.min(BAR_MAX_THICKNESS, slot - GAP * 2);
  const yTicks = [0, 0.5, 1].map((fraction) => Math.round(maxValue * fraction));
  const labelStep = Math.max(1, Math.ceil(labels.length / 8));
  const color = seriesColor(colorIndex);

  return (
    <div className="relative">
      <svg viewBox={`0 0 ${WIDTH} ${height}`} width="100%" height={height} preserveAspectRatio="none" role="img" aria-label="Bar chart">
        {yTicks.map((tick) => {
          const y = PAD_TOP + plotHeight - (tick / maxValue) * plotHeight;
          return (
            <g key={tick}>
              <line x1={PAD_LEFT} x2={WIDTH - PAD_RIGHT} y1={y} y2={y} stroke={CHART_CHROME.grid} strokeWidth={1} />
              <text x={PAD_LEFT - 8} y={y + 3} textAnchor="end" fontSize={10} fill={CHART_CHROME.textMuted}>
                {formatValue(tick)}
              </text>
            </g>
          );
        })}

        {values.map((value, i) => {
          const barHeight = (value / maxValue) * plotHeight;
          const x = PAD_LEFT + i * slot + (slot - barWidth) / 2;
          const y = PAD_TOP + plotHeight - barHeight;
          const isActive = hoverIndex === i;
          return (
            <g key={labels[i]}>
              <rect
                x={x}
                y={y}
                width={barWidth}
                height={Math.max(barHeight, 1)}
                rx={4}
                fill={color}
                opacity={isActive ? 1 : 0.85}
                onMouseEnter={(event) => {
                  setHoverIndex(i);
                  const rect = event.currentTarget.ownerSVGElement?.getBoundingClientRect();
                  setTooltip({
                    x: rect ? ((x + barWidth / 2) / WIDTH) * rect.width : 0,
                    y: rect ? (y / height) * rect.height : 0,
                    title: labels[i],
                    rows: [{ label: 'Value', value: formatValue(value), color }],
                  });
                }}
                onMouseLeave={() => {
                  setHoverIndex(null);
                  setTooltip(null);
                }}
              />
              {i === maxIndex ? (
                <text x={x + barWidth / 2} y={y - 6} textAnchor="middle" fontSize={10} fill={CHART_CHROME.textSecondary}>
                  {formatValue(value)}
                </text>
              ) : null}
            </g>
          );
        })}

        {labels.map((label, i) =>
          i % labelStep === 0 ? (
            <text key={label} x={PAD_LEFT + i * slot + slot / 2} y={height - 8} textAnchor="middle" fontSize={10} fill={CHART_CHROME.textMuted}>
              {label}
            </text>
          ) : null
        )}
      </svg>
      <ChartTooltip tooltip={tooltip} />
    </div>
  );
}
