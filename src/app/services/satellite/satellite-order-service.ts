import { Injectable } from '@angular/core';
import { delay, map, Observable, of, tap } from 'rxjs';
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

const storageKey = (publicId: string) => `sigpro_satellite_priorities_${publicId}`;

// Mock only, until the backend endpoint exists: derives a deterministic small number from the opaque public id
// so every satellite gets stable, different mock data. It is not an id and is never sent or shown.
function mockSeed(publicId: string): number {
  let hash = 0;
  for (const ch of publicId) hash = (hash * 31 + ch.charCodeAt(0)) % 1000;
  return hash;
}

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
  getPriorityOrders(publicId: string): Observable<SatelliteOrder[]> {
    return this.mockPriorityOrders(publicId);
  }

  private mockPriorityOrders(publicId: string): Observable<SatelliteOrder[]> {
    return of(null).pipe(
      delay(400),
      map(() => {
        const seed = mockSeed(publicId);
        const total = 45 + (seed % 7) * 6;
        const all = Array.from({ length: total }, (_, i) => this.buildOrder(seed, i));
        const saved = this.readSaved(publicId);
        if (!saved) return all;
        const rank = new Map(saved.map((id, i) => [id, i]));
        // Orders missing from the saved sequence (new assignments) go last, keeping their default order.
        return all.slice().sort((a, b) => (rank.get(a.order.documentId) ?? 1e9) - (rank.get(b.order.documentId) ?? 1e9));
      }),
    );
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

  private buildOrder(seed: number, index: number): SatelliteOrder {
    const number = 20000 + seed * 1000 + index;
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
