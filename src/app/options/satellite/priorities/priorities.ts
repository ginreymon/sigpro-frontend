import { DecimalPipe } from '@angular/common';
import { Component, computed, inject, signal, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { WorkSpaceLayout } from '../../../layouts/work-space-layout/work-space-layout';
import { PanelLayout } from '../../../shared/components/layout/panel-layout/panel-layout';
import { UiIcon } from '../../../shared/elements/ui-icon/ui-icon';
import { UiButton } from '../../../shared/elements/ui-button/ui-button';
import { PriorityOrderList } from './priority-order-list';

type OrderStatusKey = 'toSend' | 'inProduction' | 'toPickUp' | 'received';

interface SatelliteSummary {
  id: number;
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
  { id: 1, name: 'Confecciones Andina', orders: { toSend: 6, inProduction: 14, toPickUp: 3, received: 42 } },
  { id: 2, name: 'Taller San José', orders: { toSend: 2, inProduction: 9, toPickUp: 5, received: 31 } },
  { id: 3, name: 'Manufacturas del Valle', orders: { toSend: 0, inProduction: 11, toPickUp: 1, received: 27 } },
  { id: 4, name: 'Textiles La Esperanza', orders: { toSend: 8, inProduction: 4, toPickUp: 0, received: 18 } },
  { id: 5, name: 'Costuras Bello', orders: { toSend: 3, inProduction: 7, toPickUp: 2, received: 35 } },
  { id: 6, name: 'Satélite El Poblado', orders: { toSend: 1, inProduction: 12, toPickUp: 4, received: 22 } },
  { id: 7, name: 'Maquilas del Norte', orders: { toSend: 99999, inProduction: 12480, toPickUp: 305, received: 99999 } },
];

const STATUSES: StatusDef[] = [
  { key: 'toSend', label: 'Por enviar', icon: 'upload', tone: 'bg-brand-50 text-brand-700', bar: 'bg-slate-400' },
  { key: 'inProduction', label: 'En confección', icon: 'gears', tone: 'bg-brand-50 text-brand-700', bar: 'bg-brand-400' },
  { key: 'toPickUp', label: 'Por recoger', icon: 'truck', tone: 'bg-brand-50 text-brand-700', bar: 'bg-amber-500' },
  { key: 'received', label: 'Recibidas', icon: 'circleCheck', tone: 'bg-brand-50 text-brand-700', bar: 'bg-green-500' },
];

@Component({
  selector: 'app-priorities',
  imports: [PanelLayout, WorkSpaceLayout, UiIcon, UiButton, DecimalPipe, RouterLink, PriorityOrderList],
  templateUrl: './priorities.html',
})
export class Priorities {
  readonly orderList = viewChild(PriorityOrderList);
  readonly statuses = STATUSES;
  readonly satellites = signal<SatelliteSummary[]>(MOCK_SATELLITES);

  private route = inject(ActivatedRoute);
  private router = inject(Router);

  // Selected satellite lives in the URL (?satelliteId=) so the detail is linkable and survives reloads.
  readonly selectedId = toSignal(
    this.route.queryParamMap.pipe(map((params) => this.parseId(params.get('satelliteId')))),
    { initialValue: this.parseId(this.route.snapshot.queryParamMap.get('satelliteId')) },
  );
  readonly selected = computed(() => this.satellites().find((s) => s.id === this.selectedId()) ?? null);

  back(): void {
    this.router.navigate([], { relativeTo: this.route, queryParams: { satelliteId: null }, queryParamsHandling: 'merge' });
  }

  private parseId(raw: string | null): number | null {
    const id = Number(raw);
    return raw !== null && Number.isInteger(id) && id > 0 ? id : null;
  }

  total(satellite: SatelliteSummary): number {
    return Object.values(satellite.orders).reduce((sum, n) => sum + n, 0);
  }

  share(satellite: SatelliteSummary, key: OrderStatusKey): number {
    const total = this.total(satellite);
    return total ? Math.round((satellite.orders[key] / total) * 100) : 0;
  }
}
