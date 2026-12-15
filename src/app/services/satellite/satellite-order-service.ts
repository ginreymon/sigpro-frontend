import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { PriorityVersions, PrioritySkuSelection, SatellitePriorityOrder } from '../../models/satellite/satellite-priorities';

export interface SatelliteOrder {
  documentId: string;
  documentType: string;
  documentNumber: number;
  reference: string;
  destination: string | null;
  createdAt: string;
  inputsSent: boolean; // supplies already sent to the satellite: the card shows a status chip instead of the button
  inputsSentAt: string | null; // UTC ISO of the first send; null when unknown
  selectionMode?: 'COLOR' | 'SIZE' | 'SKU' | null; // not null = the priority was sent (envelope on the badge)
}

/** Every token must match reference, OP (number or "OP number") or destination. */
export function matchesSatelliteOrder(order: SatelliteOrder, query: string): boolean {
  const tokens = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!tokens.length) return true;
  const haystack = [order.reference, `${order.documentType} ${order.documentNumber}`, order.destination ?? ''].join(' ').toLowerCase();
  return tokens.every((t) => haystack.includes(t));
}

/**
 * Priority sequence of a satellite's open production orders (first = highest priority).
 * The orders come from GET /satellites/priorities/, already sorted by the saved sequence. Saving and sending the
 * sequence use the backend; sending an order's supplies is a save that also sets its `inputs_sent` flag.
 */
@Injectable({ providedIn: 'root' })
export class SatelliteOrderService {
  private http = inject(HttpClient);

  private url(publicId: string, action: 'orders' | 'publish'): string {
    return `${environment.BASE_API_URL}/satellites/priorities/${publicId}/${action}/`;
  }

  /** Maps API orders to the UI shape, keeping the backend order. */
  sequence(apiOrders: SatellitePriorityOrder[]): SatelliteOrder[] {
    return apiOrders.map(
      (o): SatelliteOrder => ({
        documentId: String(o.op_rowid), // `document_id` repeats across orders (e.g. "001"); op_rowid is the unique key
        documentType: o.document_type.trim(), // the ERP pads the type with spaces ("PS ")
        documentNumber: o.document_number,
        reference: o.reference,
        destination: o.destination,
        createdAt: o.created_at,
        inputsSent: o.priority?.inputs_sent ?? false,
        inputsSentAt: o.priority?.inputs_sent_at ?? null,
        selectionMode: o.selectionMode ?? null,
      }),
    );
  }

  /** OP detail with the satellite's own quantities (same shape as the production OP detail). */
  getOrderDetail(publicId: string, docType: string, docNumber: number): Observable<any> {
    return this.http.get<any>(`${environment.BASE_API_URL}/satellites/${publicId}/production-orders/${docType}/${docNumber}/`);
  }

  /**
   * Saves the sequence; `version` is the draft version the client loaded (409 when it is stale).
   * `inputsSentId` also marks that order's supplies as sent, in the same backend transaction.
   * `skus` also stores the SKU ranks of one OP, in the same transaction.
   */
  savePriorities(publicId: string, version: number, orderedIds: string[], inputsSentId?: string, skus?: PrioritySkuSelection): Observable<PriorityVersions> {
    const body: { version: number; order: number[]; inputs_sent_op_rowid?: number; skus?: PrioritySkuSelection[] } = { version, order: orderedIds.map(Number) };
    if (inputsSentId !== undefined) body.inputs_sent_op_rowid = Number(inputsSentId);
    if (skus) body.skus = [skus];
    return this.http.put<PriorityVersions>(this.url(publicId, 'orders'), body);
  }

  /** Sends the saved sequence to the satellite. */
  sendPriorities(publicId: string): Observable<PriorityVersions> {
    return this.http.post<PriorityVersions>(this.url(publicId, 'publish'), {});
  }
}
