'use client';

import { useId, useMemo, useState } from 'react';
import { seriesColor, CHART_CHROME } from '@/lib/chart-colors';
import { ChartTooltip, type TooltipState } from './chart-tooltip';
import { ChartLegend } from './chart-legend';

export interface LineChartSeries {
  label: string;
  data: number[];
}

interface LineChartProps {
  labels: string[];
  series: LineChartSeries[];
  height?: number;
  // eslint-disable-next-line no-unused-vars -- type-only signature; base rule doesn't parse TS call signatures
  formatValue?: (value: number) => string;
}

const WIDTH = 640;
const PAD_LEFT = 44;
const PAD_RIGHT = 12;
const PAD_TOP = 16;
const PAD_BOTTOM = 28;

function niceMax(value: number): number {
  if (value <= 0) return 10;
  const magnitude = 10 ** Math.floor(Math.log10(value));
  const normalized = value / magnitude;
  const step = normalized <= 1 ? 1 : normalized <= 2 ? 2 : normalized <= 5 ? 5 : 10;
  return step * magnitude;
}

export function LineChart({ labels, series, height = 240, formatValue = (v) => v.toLocaleString() }: LineChartProps) {
  const gradientId = useId();
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);
  const [tooltip, setTooltip] = useState<TooltipState | null>(null);

  const plotWidth = WIDTH - PAD_LEFT - PAD_RIGHT;
  const plotHeight = height - PAD_TOP - PAD_BOTTOM;

  const maxValue = useMemo(() => {
    const max = Math.max(1, ...series.flatMap((s) => s.data));
    return niceMax(max);
  }, [series]);

  const xFor = (index: number) => PAD_LEFT + (labels.length <= 1 ? 0 : (index / (labels.length - 1)) * plotWidth);
  const yFor = (value: number) => PAD_TOP + plotHeight - (value / maxValue) * plotHeight;

  const linePaths = series.map((s) => s.data.map((v, i) => `${i === 0 ? 'M' : 'L'} ${xFor(i)} ${yFor(v)}`).join(' '));
  const areaPath =
    series.length === 1
      ? `${linePaths[0]} L ${xFor(labels.length - 1)} ${PAD_TOP + plotHeight} L ${xFor(0)} ${PAD_TOP + plotHeight} Z`
      : null;

  const yTicks = [0, 0.5, 1].map((fraction) => Math.round(maxValue * fraction));
  const labelStep = Math.max(1, Math.ceil(labels.length / 6));

  const handleMove = (event: React.MouseEvent<SVGSVGElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const relativeX = ((event.clientX - rect.left) / rect.width) * WIDTH;
    const index = Math.round(((relativeX - PAD_LEFT) / plotWidth) * (labels.length - 1));
    const clamped = Math.min(labels.length - 1, Math.max(0, index));
    setHoverIndex(clamped);
    setTooltip({
      x: (event.clientX - rect.left),
      y: (event.clientY - rect.top),
      title: labels[clamped],
      rows: series.map((s, i) => ({ label: s.label, value: formatValue(s.data[clamped]), color: seriesColor(i) })),
    });
  };

  return (
    <div className="relative">
      <svg
        viewBox={`0 0 ${WIDTH} ${height}`}
        width="100%"
        height={height}
        preserveAspectRatio="none"
        role="img"
        aria-label="Line chart"
        onMouseMove={handleMove}
        onMouseLeave={() => {
          setHoverIndex(null);
          setTooltip(null);
        }}
      >
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={seriesColor(0)} stopOpacity={0.12} />
            <stop offset="100%" stopColor={seriesColor(0)} stopOpacity={0} />
          </linearGradient>
        </defs>

        {yTicks.map((tick) => (
          <g key={tick}>
            <line
              x1={PAD_LEFT}
              x2={WIDTH - PAD_RIGHT}
              y1={yFor(tick)}
              y2={yFor(tick)}
              stroke={CHART_CHROME.grid}
              strokeWidth={1}
            />
            <text x={PAD_LEFT - 8} y={yFor(tick) + 3} textAnchor="end" fontSize={10} fill={CHART_CHROME.textMuted}>
              {formatValue(tick)}
            </text>
          </g>
        ))}

        {labels.map((label, i) =>
          i % labelStep === 0 ? (
            <text key={label} x={xFor(i)} y={height - 8} textAnchor="middle" fontSize={10} fill={CHART_CHROME.textMuted}>
              {label}
            </text>
          ) : null
        )}

        {areaPath ? <path d={areaPath} fill={`url(#${gradientId})`} stroke="none" /> : null}

        {linePaths.map((d, i) => (
          <path key={series[i].label} d={d} fill="none" stroke={seriesColor(i)} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
        ))}

        {hoverIndex !== null ? (
          <line
            x1={xFor(hoverIndex)}
            x2={xFor(hoverIndex)}
            y1={PAD_TOP}
            y2={PAD_TOP + plotHeight}
            stroke={CHART_CHROME.axis}
            strokeWidth={1}
          />
        ) : null}

        {series.map((s, i) => {
          const lastIndex = s.data.length - 1;
          const activeIndex = hoverIndex ?? lastIndex;
          return (
            <circle
              key={s.label}
              cx={xFor(activeIndex)}
              cy={yFor(s.data[activeIndex])}
              r={4}
              fill={seriesColor(i)}
              stroke={CHART_CHROME.surface}
              strokeWidth={2}
            />
          );
        })}
      </svg>
      <ChartTooltip tooltip={tooltip} />
      <ChartLegend items={series.map((s, i) => ({ label: s.label, color: seriesColor(i) }))} />
    </div>
  );
}
