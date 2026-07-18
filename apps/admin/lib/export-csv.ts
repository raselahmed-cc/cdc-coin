export interface CsvColumn<T> {
  header: string;
  // eslint-disable-next-line no-unused-vars -- type-only signature; base rule doesn't parse TS call signatures
  accessor: (row: T) => string | number;
}

function escapeCsvCell(value: string | number): string {
  const text = String(value);
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function exportToCsv<T>(filename: string, columns: CsvColumn<T>[], rows: T[]): void {
  const header = columns.map((col) => escapeCsvCell(col.header)).join(',');
  const lines = rows.map((row) => columns.map((col) => escapeCsvCell(col.accessor(row))).join(','));
  const csv = [header, ...lines].join('\r\n');

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename.endsWith('.csv') ? filename : `${filename}.csv`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}
