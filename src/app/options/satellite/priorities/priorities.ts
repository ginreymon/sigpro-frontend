import { DecimalPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { WorkSpaceLayout } from '../../../layouts/work-space-layout/work-space-layout';
import { PanelLayout } from '../../../shared/components/layout/panel-layout/panel-layout';
import { UiIcon } from '../../../shared/elements/ui-icon/ui-icon';
import { PriorityOrderList } from './priority-order-list';

type OrderStatusKey = 'toSend' | 'inProduction' | 'toPickUp' | 'received';

interface SatelliteSummary {
  publicId: string; // opaque public UUID used in the URL; the real DB id never reaches the frontend
  name: string;
  orders: Record<OrderStatusKey, number>;
}

interface StatusDef {
  key: OrderStatusKey;
  label: string;
  icon: string;
  tone: string; // tinted icon background + text (full literal classes so Tailwind detects them)
  bar: string; // share-bar fill color
}

// Mock API response — replace with the backend service call when the endpoint exists.
const MOCK_SATELLITES: SatelliteSummary[] = [
  { publicId: '6b19541b-533c-43e8-ba22-5dc1fed9e570', name: 'Confecciones Andina', orders: { toSend: 6, inProduction: 14, toPickUp: 3, received: 42 } },
  { publicId: '0d3f8c7a-2e41-4b9e-9a57-1c6d2f8b3e10', name: 'Taller San José', orders: { toSend: 2, inProduction: 9, toPickUp: 5, received: 31 } },
  { publicId: 'a41c92e5-7b38-4d06-8f1a-5e9c0b7d2a63', name: 'Manufacturas del Valle', orders: { toSend: 0, inProduction: 11, toPickUp: 1, received: 27 } },
  { publicId: '3e7a5d90-c1f4-48b2-b6e3-9d08a4c71f25', name: 'Textiles La Esperanza', orders: { toSend: 8, inProduction: 4, toPickUp: 0, received: 18 } },
  { publicId: 'f2b86c13-9a07-4e5d-8c3b-7a1e6d049b58', name: 'Costuras Bello', orders: { toSend: 3, inProduction: 7, toPickUp: 2, received: 35 } },
  { publicId: '52c9e0a8-d6b1-4f73-a285-3b94e7c1d06f', name: 'Satélite El Poblado', orders: { toSend: 1, inProduction: 12, toPickUp: 4, received: 22 } },
  { publicId: 'c8d17f46-0e93-4a2b-91d5-e6b3a8f20c74', name: 'Maquilas del Norte', orders: { toSend: 99999, inProduction: 12480, toPickUp: 305, received: 99999 } },
];

const STATUSES: StatusDef[] = [
  { key: 'toSend', label: 'Por enviar', icon: 'upload', tone: 'bg-brand-50 text-brand-700', bar: 'bg-slate-400' },
  { key: 'inProduction', label: 'En confección', icon: 'gears', tone: 'bg-brand-50 text-brand-700', bar: 'bg-brand-400' },
  { key: 'toPickUp', label: 'Por recoger', icon: 'truck', tone: 'bg-brand-50 text-brand-700', bar: 'bg-amber-500' },
  { key: 'received', label: 'Recibidas', icon: 'circleCheck', tone: 'bg-brand-50 text-brand-700', bar: 'bg-green-500' },
];

@Component({
  selector: 'app-priorities',
  imports: [PanelLayout, WorkSpaceLayout, UiIcon, DecimalPipe, RouterLink, PriorityOrderList],
  templateUrl: './priorities.html',
})
export class Priorities {
  readonly statuses = STATUSES;
  readonly satellites = signal<SatelliteSummary[]>([]);

  private route = inject(ActivatedRoute);
  private router = inject(Router);

  // The selected satellite lives in the URL path (/satellites/priorities/:publicId) so the detail is linkable and
  // survives reloads. The value is an opaque public UUID: it is never decoded, only checked for non-empty.
  readonly selectedId = toSignal(
    this.route.paramMap.pipe(map((params) => this.cleanId(params.get('publicId')))),
    { initialValue: this.cleanId(this.route.snapshot?.paramMap?.get('publicId') ?? null) },
  );
  readonly selected = computed(() => {
    const id = this.selectedId();
    return id === null ? null : (this.satellites().find((s) => s.publicId === id) ?? null);
  });

  constructor() {
    // Mock list until the backend endpoint exists.
    this.satellites.set(MOCK_SATELLITES);
  }

  back(): void {
    this.router.navigate(['/satellites/priorities']);
  }

  private cleanId(raw: string | null): string | null {
    return raw !== null && raw.trim() !== '' ? raw.trim() : null;
  }

  total(satellite: SatelliteSummary): number {
    return Object.values(satellite.orders).reduce((sum, n) => sum + n, 0);
  }

  share(satellite: SatelliteSummary, key: OrderStatusKey): number {
    const total = this.total(satellite);
    return total ? Math.round((satellite.orders[key] / total) * 100) : 0;
  }
}
