'use client';

import { useMemo, useState } from 'react';
import { cardClass, mutedTextClass } from '@/lib/ui';
import { exportToCsv } from '@/lib/export-csv';

/* eslint-disable no-unused-vars -- type-only call signatures; base rule doesn't parse TS function types */
export interface DataTableColumn<T> {
  key: string;
  header: string;
  accessor: (row: T) => string | number;
  render?: (row: T) => React.ReactNode;
  sortable?: boolean;
  align?: 'left' | 'right';
}

export interface DataTableFilter<T> {
  key: string;
  label: string;
  options: string[];
  getValue: (row: T) => string;
}

interface DataTableProps<T> {
  title: string;
  description?: string;
  columns: DataTableColumn<T>[];
  data: T[];
  rowKey: (row: T) => string;
  filters?: DataTableFilter<T>[];
  searchPlaceholder?: string;
  getSearchText?: (row: T) => string;
  pageSize?: number;
  exportFilename?: string;
  canExport?: boolean;
  actionsHeader?: string;
  renderActions?: (row: T) => React.ReactNode;
}
/* eslint-enable no-unused-vars */

type SortDir = 'asc' | 'desc';

export function DataTable<T>({
  title,
  description,
  columns,
  data,
  rowKey,
  filters = [],
  searchPlaceholder = 'Search...',
  getSearchText,
  pageSize = 10,
  exportFilename = 'export',
  canExport = true,
  actionsHeader,
  renderActions,
}: DataTableProps<T>) {
  const [search, setSearch] = useState('');
  const [activeFilters, setActiveFilters] = useState<Record<string, string>>({});
  const [sort, setSort] = useState<{ key: string; dir: SortDir } | null>(null);
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return data.filter((row) => {
      if (query) {
        const text = (getSearchText ? getSearchText(row) : columns.map((c) => c.accessor(row)).join(' ')).toLowerCase();
        if (!text.includes(query)) return false;
      }
      return filters.every((filter) => {
        const active = activeFilters[filter.key];
        return !active || active === 'All' || filter.getValue(row) === active;
      });
    });
  }, [data, search, activeFilters, filters, getSearchText, columns]);

  const sorted = useMemo(() => {
    if (!sort) return filtered;
    const column = columns.find((c) => c.key === sort.key);
    if (!column) return filtered;
    const copy = [...filtered];
    copy.sort((a, b) => {
      const av = column.accessor(a);
      const bv = column.accessor(b);
      const cmp = typeof av === 'number' && typeof bv === 'number' ? av - bv : String(av).localeCompare(String(bv));
      return sort.dir === 'asc' ? cmp : -cmp;
    });
    return copy;
  }, [filtered, sort, columns]);

  const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const pageRows = sorted.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const toggleSort = (key: string) => {
    setSort((current) => {
      if (!current || current.key !== key) return { key, dir: 'asc' };
      if (current.dir === 'asc') return { key, dir: 'desc' };
      return null;
    });
  };

  const handleExport = () => {
    exportToCsv(
      exportFilename,
      columns.map((c) => ({ header: c.header, accessor: c.accessor })),
      sorted
    );
  };

  return (
    <div className={cardClass}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold">{title}</h2>
          {description ? <p className={`mt-1 text-sm ${mutedTextClass}`}>{description}</p> : null}
        </div>
        {canExport ? (
          <button
            onClick={handleExport}
            className="rounded-full bg-cyan-500/10 px-3 py-1.5 text-sm font-semibold text-cyan-600 transition hover:bg-cyan-500/20 dark:text-cyan-400"
          >
            Export CSV
          </button>
        ) : null}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <input
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          placeholder={searchPlaceholder}
          className="w-full max-w-xs rounded-full border border-slate-200 bg-slate-50 px-4 py-2 text-sm outline-none focus:border-cyan-400 dark:border-white/10 dark:bg-slate-950/50"
        />
        {filters.map((filter) => (
          <select
            key={filter.key}
            value={activeFilters[filter.key] ?? 'All'}
            onChange={(e) => {
              setActiveFilters((current) => ({ ...current, [filter.key]: e.target.value }));
              setPage(1);
            }}
            className="rounded-full border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-cyan-400 dark:border-white/10 dark:bg-slate-950/50"
          >
            <option value="All">{filter.label}: All</option>
            {filter.options.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        ))}
        <span className={`ml-auto text-sm ${mutedTextClass}`}>{sorted.length} results</span>
      </div>

      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[640px] border-collapse text-sm">
          <thead>
            <tr className="border-b border-slate-200 dark:border-white/10">
              {columns.map((column) => (
                <th
                  key={column.key}
                  onClick={() => column.sortable !== false && toggleSort(column.key)}
                  className={`whitespace-nowrap py-2 pr-4 text-xs font-semibold uppercase tracking-wide ${mutedTextClass} ${
                    column.align === 'right' ? 'text-right' : 'text-left'
                  } ${column.sortable !== false ? 'cursor-pointer select-none hover:text-slate-700 dark:hover:text-slate-200' : ''}`}
                >
                  {column.header}
                  {sort?.key === column.key ? (sort.dir === 'asc' ? ' ▲' : ' ▼') : ''}
                </th>
              ))}
              {renderActions ? <th className={`py-2 text-xs font-semibold uppercase tracking-wide ${mutedTextClass}`}>{actionsHeader ?? 'Actions'}</th> : null}
            </tr>
          </thead>
          <tbody>
            {pageRows.map((row) => (
              <tr key={rowKey(row)} className="border-b border-slate-100 last:border-0 dark:border-white/5">
                {columns.map((column) => (
                  <td key={column.key} className={`py-3 pr-4 ${column.align === 'right' ? 'text-right' : ''}`}>
                    {column.render ? column.render(row) : column.accessor(row)}
                  </td>
                ))}
                {renderActions ? <td className="py-3">{renderActions(row)}</td> : null}
              </tr>
            ))}
            {pageRows.length === 0 ? (
              <tr>
                <td colSpan={columns.length + (renderActions ? 1 : 0)} className={`py-8 text-center ${mutedTextClass}`}>
                  No results match your filters.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>

      <div className="mt-4 flex items-center justify-between gap-3">
        <span className={`text-sm ${mutedTextClass}`}>
          Page {currentPage} of {totalPages}
        </span>
        <div className="flex gap-2">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={currentPage === 1}
            className="rounded-full border border-slate-200 px-3 py-1.5 text-sm disabled:opacity-40 dark:border-white/10"
          >
            Previous
          </button>
          <button
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={currentPage === totalPages}
            className="rounded-full border border-slate-200 px-3 py-1.5 text-sm disabled:opacity-40 dark:border-white/10"
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}
