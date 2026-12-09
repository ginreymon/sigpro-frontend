import { SkuDetail } from '../../models/production/sku-detail';
import { SkuCellState } from '../../shared/elements/ui-sku-cell/sku-cell-style';

// Placeholder cells (emptySize) have no real SKU: skuRowId 0 and no itemId.
export function isRealSku(sku: SkuDetail): boolean {
  return sku.skuRowId !== 0 || !!sku.itemId;
}

// Completed + rejected + scrap units of the SKU.
export function producedUnits(sku: SkuDetail): number {
  return Number(sku.completedQty) + Number(sku.rejectedQty) + Number(sku.wasteQty);
}

// State of a SKU from its production quantities only (no integration data): same colors as the
// integration matrix. complete = produced = ordered, open = open records, partial = something produced.
export function skuProductionState(sku: SkuDetail): SkuCellState {
  if (producedUnits(sku) === Number(sku.orderedQty)) return 'complete';
  if (sku.hasOpenRecords === true) return 'open';
  if (producedUnits(sku) > 0) return 'partial';
  return 'none';
}
