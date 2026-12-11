import { ColorRowDetail } from '../../../../../models/production/color-row-detail';
import { ProductionOrder } from '../../../../../models/production/production-order';

// One selected size cell, tied to its production order. `qty` is the ordered quantity of the cell.
export interface SelectedUnit {
  documentType: string;
  documentNumber: number;
  product: string;
  color: string;
  size: string;
  skuRowId: number;
  qty: number;
}

export interface SelectionGroup {
  label: string;
  qty: number;
}

export interface SelectionSummary {
  total: number;
  cells: number;
  bySku: SelectionGroup[];
  byColor: SelectionGroup[];
  bySize: SelectionGroup[];
  byOrder: SelectionGroup[];
}

export const EMPTY_SELECTION_SUMMARY: SelectionSummary = { total: 0, cells: 0, bySku: [], byColor: [], bySize: [], byOrder: [] };

const SIZE_PREFIX = 's:';

// Resolves the selection keys (`${color}|s:${size}`) against the order matrix. Keys are unique (Set),
// so a cell is never counted twice; custom-column keys and empty placeholder cells are ignored.
export function selectedUnits(po: ProductionOrder | null, colors: ColorRowDetail[], selection: ReadonlySet<string>): SelectedUnit[] {
  if (!po) return [];
  const units: SelectedUnit[] = [];
  for (const key of selection) {
    const sep = key.lastIndexOf('|');
    const columnKey = key.slice(sep + 1);
    if (!columnKey.startsWith(SIZE_PREFIX)) continue;
    const color = key.slice(0, sep);
    const size = columnKey.slice(SIZE_PREFIX.length);
    const sku = colors.find((c) => c.color === color)?.skus.find((s) => s.size === size);
    if (!sku || (sku.skuRowId === 0 && !sku.itemId)) continue;
    units.push({
      documentType: po.documentType, documentNumber: po.documentNumber, product: po.product,
      color, size, skuRowId: sku.skuRowId, qty: sku.orderedQty,
    });
  }
  return units;
}

function group(units: SelectedUnit[], labelOf: (u: SelectedUnit) => string): SelectionGroup[] {
  const map = new Map<string, number>();
  units.forEach((u) => map.set(labelOf(u), (map.get(labelOf(u)) ?? 0) + u.qty));
  return [...map].map(([label, qty]) => ({ label, qty })).sort((a, b) => b.qty - a.qty);
}

export function summarizeSelection(units: SelectedUnit[]): SelectionSummary {
  if (!units.length) return EMPTY_SELECTION_SUMMARY;
  return {
    total: units.reduce((n, u) => n + u.qty, 0),
    cells: units.length,
    bySku: group(units, (u) => `${u.color} · ${u.size}`),
    byColor: group(units, (u) => u.color),
    bySize: group(units, (u) => u.size),
    byOrder: group(units, (u) => `${u.documentType} ${u.documentNumber}`),
  };
}

// Rebuilds the selection so its lines (colors or columns) appear in `lines` order. A Set keeps insertion
// order, which is the selection sequence, so only the order changes: the selected keys stay identical.
export function reorderSelection(sel: ReadonlySet<string>, part: 'color' | 'column', lines: string[]): Set<string> {
  const lineOf = (key: string) => {
    const sep = key.lastIndexOf('|');
    return part === 'color' ? key.slice(0, sep) : key.slice(sep + 1);
  };
  const next = new Set<string>();
  for (const line of lines) for (const key of sel) if (lineOf(key) === line) next.add(key);
  for (const key of sel) next.add(key);
  return next;
}
