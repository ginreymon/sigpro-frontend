/** One local production record of the SKU, as returned inside sku-detail/. */
export interface SkuRecordItem {
  id: number;
  startTime: string;
  endTime: string | null;
  completedQty: number;
  scrapQty: number;
  rejectedQty: number;
  status: 'OPEN' | 'PENDING' | 'PROCESSED';
  moduleName: string;
}

export interface SkuTaskDetail {
  opRowId: number;
  opType: string;
  opNumber: number;
  reference: string;
  description: string;
  color: string;
  size: string;
  skuRowId: number;
  orderedQty: number;
  plannedQty: number;
  completedQty: number;
  wasteQty: number;
  rejectedQty: number;
  baseRouteQuantity: number;
  hasOpenRecords: boolean;
  sam: number | null;
  records?: SkuRecordItem[];
}
