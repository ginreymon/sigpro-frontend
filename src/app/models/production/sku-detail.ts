import { Totals } from './totals';

// Production record of a SKU inside an OP, with its TEP submission state.
export interface SkuRecord {
  id: number;
  ordered_quantity: number | null;
  planned_quantity: number | null;
  completed_quantity: number | null;
  scrap_quantity: number | null;
  rejected_quantity: number | null;
  recorded_quantity: number | null;
  tep_submission_id: number | null;
  tep_processed: boolean;
}

export interface SkuDetail extends Totals {
  size: string;
  skuRowId: number;
  hasOpenRecords?: boolean;
  baseRouteQuantity?: number;
  itemId?: string;
  // Every record of the SKU was already sent to TEP (false when any is pending or there are none).
  totalTepProcessed?: boolean;
  // At least one record of the SKU was already sent to TEP.
  hasProcessedRecords?: boolean;
  // Completed + scrap + rejected summed from the SKU records.
  recordedQuantity?: number;
  // Same sum, only the records already sent to TEP.
  integratedQuantity?: number;
  // recordedQuantity equals the SKU ordered quantity.
  recordsQuantityComplete?: boolean;
  // totalTepProcessed AND recordsQuantityComplete.
  tepProcessedAndComplete?: boolean;
  records?: SkuRecord[];
  // Only present when resolved via satellites/<uuid>/production-orders: saved priority of the SKU.
  // selectionMode is the mode id (0 = not prioritized); position is the saved order number (0 is valid).
  position?: number;
  selectionMode?: number;
}
