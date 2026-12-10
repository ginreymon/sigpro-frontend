import { Injectable } from '@angular/core';
import { delay, map, Observable, of, tap } from 'rxjs';
import { SatellitePriorityOrder } from '../../models/satellite/satellite-priorities';

export interface SatelliteOrder {
  documentId: string;
  documentType: string;
  documentNumber: number;
  reference: string;
  destination: string | null;
  createdAt: string;
}

const storageKey = (publicId: string) => `sigpro_satellite_priorities_${publicId}`;

/** Every token must match reference, OP (number or "OP number") or destination. */
export function matchesSatelliteOrder(order: SatelliteOrder, query: string): boolean {
  const tokens = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!tokens.length) return true;
  const haystack = [order.reference, `${order.documentType} ${order.documentNumber}`, order.destination ?? ''].join(' ').toLowerCase();
  return tokens.every((t) => haystack.includes(t));
}

/**
 * Priority sequence of a satellite's open production orders (first = highest priority).
 * The orders come from GET /satellites/priorities/. The backend has no endpoints yet to save or send the
 * sequence or to send supplies: those three methods are mocks, and the chosen order is kept in localStorage.
 */
@Injectable({ providedIn: 'root' })
export class SatelliteOrderService {
  /** Maps API orders to the UI shape and applies the locally saved sequence, if any. */
  sequence(publicId: string, apiOrders: SatellitePriorityOrder[]): SatelliteOrder[] {
    const all = apiOrders.map(
      (o): SatelliteOrder => ({
        documentId: String(o.op_rowid), // `document_id` repeats across orders (e.g. "001"); op_rowid is the unique key
        documentType: o.document_type.trim(), // the ERP pads the type with spaces ("PS ")
        documentNumber: o.document_number,
        reference: o.reference,
        destination: o.destination,
        createdAt: o.created_at,
      }),
    );
    const saved = this.readSaved(publicId);
    if (!saved) return all;
    const rank = new Map(saved.map((id, i) => [id, i]));
    // Orders missing from the saved sequence (new assignments) go last, keeping their default order.
    return all.slice().sort((a, b) => (rank.get(a.documentId) ?? 1e9) - (rank.get(b.documentId) ?? 1e9));
  }

  savePriorities(publicId: string, orderedIds: string[]): Observable<void> {
    return this.mockSave(publicId, orderedIds, 300);
  }

  private mockSave(publicId: string, orderedIds: string[], ms: number): Observable<void> {
    return of(null).pipe(
      delay(ms),
      tap(() => localStorage.setItem(storageKey(publicId), JSON.stringify(orderedIds))),
      map(() => undefined),
    );
  }

  // Mock of the "send priorities" endpoint: replace with the backend call when it exists.
  sendPriorities(publicId: string, orderedIds: string[]): Observable<void> {
    return this.mockSave(publicId, orderedIds, 900);
  }

  // Mock of the "send supplies to satellite" endpoint: replace with the backend call when it exists.
  sendSupplies(publicId: string, orderId: string): Observable<void> {
    return of(null).pipe(
      delay(900),
      map(() => undefined),
    );
  }

  private readSaved(publicId: string): string[] | null {
    try {
      const raw = localStorage.getItem(storageKey(publicId));
      const parsed = raw ? JSON.parse(raw) : null;
      return Array.isArray(parsed) ? parsed : null;
    } catch {
      return null;
    }
  }
}
