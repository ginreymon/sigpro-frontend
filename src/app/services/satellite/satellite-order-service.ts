import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { delay, map, Observable, of } from 'rxjs';
import { environment } from '../../../environments/environment';
import { PriorityVersions, SatellitePriorityOrder } from '../../models/satellite/satellite-priorities';

export interface SatelliteOrder {
  documentId: string;
  documentType: string;
  documentNumber: number;
  reference: string;
  destination: string | null;
  createdAt: string;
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
 * sequence use the backend; sending supplies has no endpoint yet and stays a mock.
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
      }),
    );
  }

  /** OP detail with the satellite's own quantities (same shape as the production OP detail). */
  getOrderDetail(publicId: string, docType: string, docNumber: number): Observable<any> {
    return this.http.get<any>(`${environment.BASE_API_URL}/satellites/${publicId}/production-orders/${docType}/${docNumber}/`);
  }

  /** Saves the sequence;`version` is the draft version the client loaded (409 when it is stale). */
  savePriorities(publicId: string, version: number, orderedIds: string[]): Observable<PriorityVersions> {
    return this.http.put<PriorityVersions>(this.url(publicId, 'orders'), { version, order: orderedIds.map(Number) });
  }

  /** Sends the saved sequence to the satellite. */
  sendPriorities(publicId: string): Observable<PriorityVersions> {
    return this.http.post<PriorityVersions>(this.url(publicId, 'publish'), {});
  }

  // Mock of the "send supplies to satellite" endpoint: replace with the backend call when it exists.
  sendSupplies(publicId: string, orderId: string): Observable<void> {
    return of(null).pipe(
      delay(900),
      map(() => undefined),
    );
  }
}
