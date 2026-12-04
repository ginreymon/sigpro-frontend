import { Injectable } from '@angular/core';
import { delay, map, Observable, of } from 'rxjs';
import { ProductionOrder } from '../../models/production/production-order';

export interface SatelliteOrder {
  order: ProductionOrder;
  extraCards: { title: string; data: string }[];
}

export interface SatelliteOrdersPage {
  page: number;
  total: number;
  results: SatelliteOrder[];
  hasMore: boolean;
}

export const SATELLITE_ORDERS_PAGE_SIZE = 12;

const STATUSES = ['Por enviar', 'En confección', 'Por recoger', 'Recibida'];
const REFERENCES = ['CAM-2041', 'PAN-1187', 'BUZ-3302', 'CHA-0915', 'SUD-4410', 'POL-2278'];
const COLORS = ['Negro', 'Blanco', 'Azul Rey', 'Rojo', 'Gris Jaspe', 'Verde Militar'];
const SIZES = ['S', 'M', 'L', 'XL'];
const BRANDS = ['Reymon', 'Kids', 'Sport'];
const LINES = ['Hombre', 'Mujer', 'Niño'];

/**
 * Paginated production orders per satellite.
 * Mock data: no backend endpoint lists orders by satellite yet. Replace the body of
 * `getOrders` with the HTTP call and keep the `SatelliteOrdersPage` contract.
 */
@Injectable({ providedIn: 'root' })
export class SatelliteOrderService {
  getOrders(satelliteId: number, page: number, search = '', pageSize = SATELLITE_ORDERS_PAGE_SIZE): Observable<SatelliteOrdersPage> {
    const total = 45 + (satelliteId % 7) * 6;
    const tokens = search.toLowerCase().split(/\s+/).filter(Boolean);

    return of(null).pipe(
      delay(400),
      map(() => {
        const all = Array.from({ length: total }, (_, i) => this.buildOrder(satelliteId, i));
        const matches = tokens.length ? all.filter((o) => this.matches(o, tokens)) : all;
        const start = (page - 1) * pageSize;
        return {
          page,
          total: matches.length,
          hasMore: start + pageSize < matches.length,
          results: matches.slice(start, start + pageSize),
        };
      }),
    );
  }

  // Every token must match reference, OP (number or "OP number"), color, SKU row id or size.
  private matches({ order }: SatelliteOrder, tokens: string[]): boolean {
    const haystack = [
      order.reference,
      `${order.documentType} ${order.documentNumber}`,
      ...order.colorRows.flatMap((c) => [c.color, ...c.skus.flatMap((k) => [k.size, String(k.skuRowId)])]),
    ]
      .join(' ')
      .toLowerCase();
    return tokens.every((t) => haystack.includes(t));
  }

  private buildOrder(satelliteId: number, index: number): SatelliteOrder {
    const number = 20000 + satelliteId * 1000 + index;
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
      colorRows: [index % COLORS.length, (index + 2) % COLORS.length].map((c, ci) => ({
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
      })),
    };
    return {
      order,
      extraCards: [
        { title: 'Colores', data: order.colorRows.map((c) => c.color).join(', ') },
        { title: 'Estado', data: STATUSES[index % STATUSES.length] },
      ],
    };
  }
}
