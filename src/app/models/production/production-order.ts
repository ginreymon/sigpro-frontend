import { AuditInfo } from './audit-info';
import { BaseDocument } from './base-document';
import { BaseProduct } from './base-product';
import { ProductClassification } from './product-classification';
import { ColorRowDetail } from './color-row-detail';
import { OrderTraceabilityStampingAudit, OrderTraceabilityTracking } from '../stamping/order-traceability';
import { StampingReferenceSam } from '../stamping/stamping-reference-sam';

export interface ProductionOrder extends BaseDocument, BaseProduct, AuditInfo {
  planId: string;
  sam?: number;
  // Only present when resolved via satellites/<uuid>/production-orders: selection mode code of the
  // OP's priority order; null when none is assigned.
  selectionMode?: 'COLOR' | 'SIZE' | 'SKU' | null;
  docStatus?: number;
  docStatusName?: string;
  classification: ProductClassification;
  colorRows: ColorRowDetail[];
  stampingAudit?: OrderTraceabilityStampingAudit;
  tracking?: OrderTraceabilityTracking[];
  // Only present when the order was resolved via stamping-orders/detail
  // (StampingOrderDetail) instead of production-orders/detail.
  referenceSams?: StampingReferenceSam[];
  orderedQty?: number;
  // Only present when the order was resolved via production-orders/processes:
  // true if the backend generated itemId in colorRows[].items.
  hasItemId?: boolean;
  // Only present when resolved via production-orders/processes; null when the reference has no
  // single machine type.
  machineTypeId?: number | null;
  machineTypeName?: string | null;
  // Only present when resolved via production-orders/processes: meters per kg (core_app_setting FABRIC_SHRINKAGE).
  fabricShrinkage?: number | null;
  // Only present when resolved via production-orders/processes: persisted audit rows (one per color) and
  // the sum of their audited meters (null when there are none). Used by CALANDRA, which works in meters.
  audit_records?: ProductionOrderAuditRecord[];
  auditedMetersTotal?: number | null;
}

export interface ProductionOrderAuditRecord {
  color: string;
  sku_rowids: number[];
  ordered_quantity: number;
  audited_quantity: number;
  audited_meters: number | string | null;
}
