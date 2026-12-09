import { DecimalPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { catchError, map, of, switchMap, tap } from 'rxjs';
import { DialogService } from '../../../services/common/dialog-service';
import { IdTokenService } from '../../../services/core/id-token-service';
import { WorkSpaceLayout } from '../../../layouts/work-space-layout/work-space-layout';
import { PanelLayout } from '../../../shared/components/layout/panel-layout/panel-layout';
import { UiIcon } from '../../../shared/elements/ui-icon/ui-icon';
import { PriorityOrderList } from './priority-order-list';

type OrderStatusKey = 'toSend' | 'inProduction' | 'toPickUp' | 'received';

interface SatelliteSummary {
  id: string; // opaque URL token provided by the backend
  satelliteId: number; // real id, only used to match the decoded URL token (mock data until the list endpoint exists)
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
const MOCK_SATELLITES: Omit<SatelliteSummary, 'id'>[] = [
  { satelliteId: 1, name: 'Confecciones Andina', orders: { toSend: 6, inProduction: 14, toPickUp: 3, received: 42 } },
  { satelliteId: 2, name: 'Taller San José', orders: { toSend: 2, inProduction: 9, toPickUp: 5, received: 31 } },
  { satelliteId: 3, name: 'Manufacturas del Valle', orders: { toSend: 0, inProduction: 11, toPickUp: 1, received: 27 } },
  { satelliteId: 4, name: 'Textiles La Esperanza', orders: { toSend: 8, inProduction: 4, toPickUp: 0, received: 18 } },
  { satelliteId: 5, name: 'Costuras Bello', orders: { toSend: 3, inProduction: 7, toPickUp: 2, received: 35 } },
  { satelliteId: 6, name: 'Satélite El Poblado', orders: { toSend: 1, inProduction: 12, toPickUp: 4, received: 22 } },
  { satelliteId: 7, name: 'Maquilas del Norte', orders: { toSend: 99999, inProduction: 12480, toPickUp: 305, received: 99999 } },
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
  private idTokens = inject(IdTokenService);
  private dialog = inject(DialogService);

  // Selected satellite lives in the URL (?satelliteId=<opaque token>) so the detail is linkable and survives reloads.
  readonly selectedId = toSignal(
    this.route.queryParamMap.pipe(map((params) => this.cleanToken(params.get('satelliteId')))),
    { initialValue: this.cleanToken(this.route.snapshot.queryParamMap.get('satelliteId')) },
  );
  readonly resolving = signal(false);
  // Real id of the selected token, resolved by the backend; null when none or invalid.
  private readonly decodedId = toSignal(
    toObservable(this.selectedId).pipe(
      tap(() => this.resolving.set(false)),
      switchMap((token) => {
        if (token === null) return of(null);
        this.resolving.set(true);
        return this.idTokens.decodeOne('satellite', token).pipe(
          catchError(() => {
            this.invalidToken();
            return of(null);
          }),
          tap(() => this.resolving.set(false)),
        );
      }),
    ),
    { initialValue: null },
  );
  readonly selected = computed(() => {
    const id = this.decodedId();
    return id === null ? null : (this.satellites().find((s) => s.satelliteId === id) ?? null);
  });

  constructor() {
    // The mock list still has numeric ids: ask the backend for their tokens (same order).
    this.idTokens
      .encode('satellite', MOCK_SATELLITES.map((s) => s.satelliteId))
      .subscribe({
        next: (tokens) => this.satellites.set(MOCK_SATELLITES.map((s, i) => ({ ...s, id: tokens[i] }))),
        error: () => this.dialog.openToast('No se pudieron cargar los satélites', 'Revisa tu conexión e intenta de nuevo.'),
      });
  }

  back(): void {
    this.router.navigate([], { relativeTo: this.route, queryParams: { satelliteId: null }, queryParamsHandling: 'merge' });
  }

  // Tokens are opaque: only reject an empty value, the backend decides whether it is valid.
  private cleanToken(raw: string | null): string | null {
    return raw !== null && raw.trim() !== '' ? raw.trim() : null;
  }

  // An undecodable token behaves like no selection: clear the param and tell the user.
  private invalidToken(): void {
    this.dialog.openToast('Satélite no válido', 'El enlace del satélite no es válido o expiró.');
    this.back();
  }

  total(satellite: SatelliteSummary): number {
    return Object.values(satellite.orders).reduce((sum, n) => sum + n, 0);
  }

  share(satellite: SatelliteSummary, key: OrderStatusKey): number {
    const total = this.total(satellite);
    return total ? Math.round((satellite.orders[key] / total) * 100) : 0;
  }
}
