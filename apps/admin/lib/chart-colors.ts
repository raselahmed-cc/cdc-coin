/**
 * References the CSS custom properties declared in app/globals.css, which
 * hold the validated light/dark values from the dataviz skill's categorical
 * palette. Using var() lets SVG marks repaint for theme changes without the
 * chart components needing to know which theme is active.
 */
export const CHART_SERIES = [
  'var(--chart-series-1)',
  'var(--chart-series-2)',
  'var(--chart-series-3)',
  'var(--chart-series-4)',
  'var(--chart-series-5)',
  'var(--chart-series-6)',
  'var(--chart-series-7)',
  'var(--chart-series-8)',
] as const;

export const CHART_STATUS = {
  good: 'var(--chart-status-good)',
  warning: 'var(--chart-status-warning)',
  serious: 'var(--chart-status-serious)',
  critical: 'var(--chart-status-critical)',
} as const;

export const CHART_CHROME = {
  surface: 'var(--chart-surface)',
  textPrimary: 'var(--chart-text-primary)',
  textSecondary: 'var(--chart-text-secondary)',
  textMuted: 'var(--chart-text-muted)',
  grid: 'var(--chart-grid)',
  axis: 'var(--chart-axis)',
} as const;

export function seriesColor(index: number): string {
  return CHART_SERIES[index % CHART_SERIES.length];
}
