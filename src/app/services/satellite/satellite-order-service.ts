import { Injectable, inject } from '@angular/core';
import { delay, map, Observable, of, switchMap, tap } from 'rxjs';
import { IdTokenService } from '../core/id-token-service';
import { ProductionOrder } from '../../models/production/production-order';

export interface SatelliteOrder {
  order: ProductionOrder;
  colors: string[];
  status: string;
  assignedAt: string; // ISO date
  progress: number; // 0-100, share of the order already manufactured
}

const STATUSES = ['Por enviar', 'En confección', 'Por recoger', 'Recibida'];
const COLORS = ['Negro', 'Blanco', 'Azul Rey', 'Rojo', 'Gris Jaspe', 'Verde Militar'];
const SIZES = ['S', 'M', 'L', 'XL'];
const REFERENCES = ['CAM-2041', 'PAN-1187', 'BUZ-3302', 'CHA-0915', 'SUD-4410', 'POL-2278'];
const BRANDS = ['Reymon', 'Kids', 'Sport'];
const LINES = ['Hombre', 'Mujer', 'Niño'];

const storageKey = (satelliteId: number) => `sigpro_satellite_priorities_${satelliteId}`;

/** Every token must match reference, OP (number or "OP number"), color, SKU row id or size. */
export function matchesSatelliteOrder({ order }: SatelliteOrder, query: string): boolean {
  const tokens = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!tokens.length) return true;
  const haystack = [
    order.reference,
    `${order.documentType} ${order.documentNumber}`,
    ...order.colorRows.flatMap((c) => [c.color, ...c.skus.flatMap((k) => [k.size, String(k.skuRowId)])]),
  ]
    .join(' ')
    .toLowerCase();
  return tokens.every((t) => haystack.includes(t));
}

/**
 * Production orders of a satellite, in priority order (first = highest priority).
 * Mock: no backend endpoint exists yet. Replace both methods with HTTP calls and keep the contracts:
 * `getPriorityOrders` returns the whole sequence; `savePriorities` receives the complete ordered ids.
 * The saved sequence is kept in localStorage so it survives reloads in the prototype.
 */
@Injectable({ providedIn: 'root' })
export class SatelliteOrderService {
  private idTokens = inject(IdTokenService);

  // The URL carries an opaque token; the mock logic below needs the numeric id, so it is decoded first.
  private withId<T>(token: string, run: (id: number) => Observable<T>): Observable<T> {
    return this.idTokens.decodeOne('satellite', token).pipe(switchMap(run));
  }

  getPriorityOrders(satelliteToken: string): Observable<SatelliteOrder[]> {
    return this.withId(satelliteToken, (satelliteId) => this.mockPriorityOrders(satelliteId));
  }

  private mockPriorityOrders(satelliteId: number): Observable<SatelliteOrder[]> {
    return of(null).pipe(
      delay(400),
      map(() => {
        const total = 45 + (satelliteId % 7) * 6;
        const all = Array.from({ length: total }, (_, i) => this.buildOrder(satelliteId, i));
        const saved = this.readSaved(satelliteId);
        if (!saved) return all;
        const rank = new Map(saved.map((id, i) => [id, i]));
        // Orders missing from the saved sequence (new assignments) go last, keeping their default order.
        return all.slice().sort((a, b) => (rank.get(a.order.documentId) ?? 1e9) - (rank.get(b.order.documentId) ?? 1e9));
      }),
    );
  }

  savePriorities(satelliteToken: string, orderedIds: string[]): Observable<void> {
    return this.withId(satelliteToken, (satelliteId) => this.mockSave(satelliteId, orderedIds, 300));
  }

  private mockSave(satelliteId: number, orderedIds: string[], ms: number): Observable<void> {
    return of(null).pipe(
      delay(ms),
      tap(() => localStorage.setItem(storageKey(satelliteId), JSON.stringify(orderedIds))),
      map(() => undefined),
    );
  }

  // Mock of the "send priorities" endpoint: replace with the backend call when it exists.
  sendPriorities(satelliteToken: string, orderedIds: string[]): Observable<void> {
    return this.withId(satelliteToken, (satelliteId) => this.mockSave(satelliteId, orderedIds, 900));
  }

  // Mock of the "send supplies to satellite" endpoint: replace with the backend call when it exists.
  sendSupplies(satelliteToken: string, orderId: string): Observable<void> {
    return this.withId(satelliteToken, () => of(null).pipe(
      delay(900),
      map(() => undefined),
    ));
  }

  private readSaved(satelliteId: number): string[] | null {
    try {
      const raw = localStorage.getItem(storageKey(satelliteId));
      const parsed = raw ? JSON.parse(raw) : null;
      return Array.isArray(parsed) ? parsed : null;
    } catch {
      return null;
    }
  }

  private buildOrder(satelliteId: number, index: number): SatelliteOrder {
    const number = 20000 + satelliteId * 1000 + index;
    const colorRows = [index % COLORS.length, (index + 2) % COLORS.length].map((c, ci) => ({
      color: COLORS[c],
      totals: { orderedQty: 0, plannedQty: 0, completedQty: 0, wasteQty: 0, rejectedQty: 0 },
      skus: SIZES.map((size, si) => ({
        size,
        skuRowId: number * 100 + ci * 10 + si,
        orderedQty: 0,
        plannedQty: 0,
        completedQty: 0,
        wasteQty: 0,
        rejectedQty: 0,
      })),
    }));
    const order: ProductionOrder = {
      rowId: number,
      documentId: `OP-${number}`,
      documentType: 'OP',
      documentNumber: number,
      reference: REFERENCES[index % REFERENCES.length],
      referenceRowId: index,
      description: '',
      product: '',
      planId: '300',
      createdAt: '',
      status: 0,
      destination: '',
      classification: {
        brand: BRANDS[index % BRANDS.length],
        line: LINES[index % LINES.length],
        commercial: 'Regular',
        manufacture: 'Camiseta',
        print: 'Sin estampación',
      },
      colorRows,
    };
    return {
      order,
      colors: colorRows.map((c) => c.color),
      status: STATUSES[index % STATUSES.length],
      assignedAt: `2026-11-${String(10 + (number % 15)).padStart(2, '0')}`,
      progress: (index * 17) % 101,
    };
  }
}
