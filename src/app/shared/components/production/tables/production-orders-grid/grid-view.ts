import { TemplateRef } from '@angular/core';
import { ProductionTableCustomColumn } from '../production-orders-table/production-table-custom-column';

// Shared contract and helpers of the two grid views (colors / sizes): the selection keys, the
// selection queries and the interactive cell classes live here once so both views stay identical.

export interface GridCellToggle {
  event: Event;
  color: string;
  key: string;
}

// Fixed layout (rem): first column and Total are fixed, the data columns share the rest equally.
const FIRST_COL_REM = 9;
const TOTAL_COL_REM = 5;
const MIN_DATA_COL_REM = 4.5;

export const gridLayout = {
  firstCol: FIRST_COL_REM,
  totalCol: TOTAL_COL_REM,
  // Below this width the table scrolls horizontally instead of squeezing its columns.
  minWidth: (dataCols: number) => FIRST_COL_REM + TOTAL_COL_REM + MIN_DATA_COL_REM * dataCols,
};

export const sizeKey = (size: string) => `s:${size}`;
export const customKey = (col: ProductionTableCustomColumn) => `c:${col.templateName}`;
const cellKey = (color: string, columnKey: string) => `${color}|${columnKey}`;

export const isCellSelected = (sel: ReadonlySet<string>, color: string, key: string) => sel.has(cellKey(color, key));

export const isRowSelected = (sel: ReadonlySet<string>, color: string, keys: string[]) =>
  keys.length > 0 && keys.every((k) => isCellSelected(sel, color, k));

export const isColumnSelected = (sel: ReadonlySet<string>, colors: { color: string }[], key: string) =>
  colors.length > 0 && colors.every((c) => isCellSelected(sel, c.color, key));

// 1-based selection order of the fully selected lines. A Set keeps insertion order, so the first
// appearance of a line among the cell keys is when the user picked it (re-selecting moves it last).
function selectionOrder(sel: ReadonlySet<string>, part: 'color' | 'column', isFull: (line: string) => boolean): Map<string, number> {
  const order = new Map<string, number>();
  const seen = new Set<string>();
  for (const key of sel) {
    const sep = key.lastIndexOf('|');
    const line = part === 'color' ? key.slice(0, sep) : key.slice(sep + 1);
    if (seen.has(line)) continue;
    seen.add(line);
    if (isFull(line)) order.set(line, order.size + 1);
  }
  return order;
}

export const NO_ORDER: ReadonlyMap<string, number> = new Map();

// Order of the fully selected colors (lines selected through a color header/row).
export const colorSelectionOrder = (sel: ReadonlySet<string>, keys: string[]) =>
  selectionOrder(sel, 'color', (color) => isRowSelected(sel, color, keys));

// Order of the fully selected size/custom columns.
export const columnSelectionOrder = (sel: ReadonlySet<string>, colors: { color: string }[]) =>
  selectionOrder(sel, 'column', (key) => isColumnSelected(sel, colors, key));

const INTERACTIVE ='cursor-pointer outline-none transition-colors focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-300 ';

export function interactiveCellCls(interactive: boolean, selected: boolean): string {
  if (!interactive) return '';
  return INTERACTIVE + (selected
    ? 'bg-brand-50 dark:bg-brand-900/40 shadow-[inset_0_0_0_1px_var(--color-brand-300)]'
    : 'hover:bg-brand-50/60 dark:hover:bg-brand-900/20');
}

export function interactiveHeaderCls(interactive: boolean, selected: boolean): string {
  if (!interactive) return '';
  return INTERACTIVE + (selected
    // Same 1px brand outline as the selected cells, so a selected header and its cells read as one line.
    ? '!bg-brand-100 !text-brand-700 shadow-[inset_0_0_0_1px_var(--color-brand-300)] dark:!bg-brand-800 dark:!text-brand-100'
    : 'hover:!bg-brand-50 dark:hover:!bg-brand-900/30');
}

// Body-cell paddings shared by both views.
export const FIRST_CELL = 'sticky left-0 z-10 bg-white px-3 py-2 dark:bg-slate-900';
export const DATA_CELL = 'px-2 py-2 text-center align-middle';
export const TOTAL_CELL = 'px-3 py-2 text-right font-semibold text-gray-900';

// Context of the totals template of a custom column.
export type GridTemplateMap = Map<string, TemplateRef<any>>;
