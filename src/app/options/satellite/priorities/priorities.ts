import { Component, signal } from '@angular/core';
import { PanelLayout } from '../../../shared/components/layout/panel-layout/panel-layout';
import { UiIcon } from '../../../shared/elements/ui-icon/ui-icon';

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
}

// Mock API response — replace with the backend service call when the endpoint exists.
const MOCK_SATELLITES: SatelliteSummary[] = [
  { id: 1, name: 'Confecciones Andina', orders: { toSend: 6, inProduction: 14, toPickUp: 3, received: 42 } },
  { id: 2, name: 'Taller San José', orders: { toSend: 2, inProduction: 9, toPickUp: 5, received: 31 } },
  { id: 3, name: 'Manufacturas del Valle', orders: { toSend: 0, inProduction: 11, toPickUp: 1, received: 27 } },
  { id: 4, name: 'Textiles La Esperanza', orders: { toSend: 8, inProduction: 4, toPickUp: 0, received: 18 } },
  { id: 5, name: 'Costuras Bello', orders: { toSend: 3, inProduction: 7, toPickUp: 2, received: 35 } },
  { id: 6, name: 'Satélite El Poblado', orders: { toSend: 1, inProduction: 12, toPickUp: 4, received: 22 } },
];

const STATUSES: StatusDef[] = [
  { key: 'toSend', label: 'Por enviar', icon: 'upload', tone: 'bg-slate-100 text-slate-700' },
  { key: 'inProduction', label: 'En confección', icon: 'gears', tone: 'bg-brand-50 text-brand-700' },
  { key: 'toPickUp', label: 'Por recoger', icon: 'truck', tone: 'bg-amber-100 text-amber-700' },
  { key: 'received', label: 'Recibidas', icon: 'circleCheck', tone: 'bg-green-100 text-green-700' },
];

@Component({
  selector: 'app-priorities',
  imports: [PanelLayout, UiIcon],
  templateUrl: './priorities.html',
})
export class Priorities {
  readonly statuses = STATUSES;
  readonly satellites = signal<SatelliteSummary[]>(MOCK_SATELLITES);
}
