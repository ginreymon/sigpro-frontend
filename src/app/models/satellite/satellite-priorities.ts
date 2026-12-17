// Response of GET /api/v1/satellites/priorities/ (snake_case, exactly as the backend returns it).

export interface SatelliteStatistics {
  to_send: number;
  to_pick_up: number;
  in_confection: number;
  received: number;
  total: number;
}

export interface SatellitePriorityOrder {
  op_rowid: number;
  document_id: string;
  document_type: string;
  document_number: number;
  created_at: string;
  status: number;
  reference: string;
  reference_rowid: number;
  destination: string | null;
  destination_master_rowid: number | null;
  destination_master_id: number | null;
  destination_note: string | null;
  // How the SKUs were picked in the saved priority (camelCase, as the backend returns it); null when none were picked
  selectionMode?: 'COLOR' | 'SIZE' | 'SKU' | null;
  // null until the OP is in the saved sequence; inputs_sent_at is UTC ISO, absent when never sent (or flagged earlier)
  priority: { position: number; inputs_sent: boolean; inputs_sent_at?: string } | null;
}

export interface SatelliteSummary {
  public_id: string; // external UUID, the only satellite identifier the frontend uses
  name: string;
  nit: string | null;
  is_active: boolean;
  pickup_weekdays?: number[]; // ISO weekdays (1 = Monday .. 5 = Friday) the satellite is visited on
  statistics: SatelliteStatistics;
  priority_version: number; // draft version, sent back on save (optimistic lock)
  published_version: number | null; // last version sent to the satellite; null = never sent
  production_orders: SatellitePriorityOrder[]; // already sorted by the saved priority
}

/** A SKU and the order number of the grid column that holds it (SKUs of one column share the number). */
export interface PrioritySkuPosition {
  sku_rowid: number;
  position: number;
}

/** SKUs picked in the grid of one OP; the mode says how they were picked. */
export interface PrioritySkuSelection {
  op_rowid: number;
  selection_mode?: 'COLOR' | 'SIZE' | 'SKU' | null;
  items: PrioritySkuPosition[];
}

/** Response of the save and publish endpoints. */
export interface PriorityVersions {
  priority_version: number;
  published_version: number | null;
  /** Final saved SKU state of the OPs rewritten by the save; present only when the save carried `skus`. */
  orders?: { op_rowid: number; selection_mode: string | null; skus: { position: number; sku_rowid: number }[] }[];
}

export interface SatellitePriorities {
  statistics: SatelliteStatistics;
  satellites: SatelliteSummary[];
}
