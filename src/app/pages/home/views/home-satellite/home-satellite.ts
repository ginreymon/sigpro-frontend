import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { BehaviorSubject, catchError, combineLatest, map, of, startWith, switchMap } from 'rxjs';
import { SatelliteSummary } from '../../../../models/satellite/satellite-priorities';
import { SatellitePrioritiesService } from '../../../../services/satellite/satellite-priorities-service';
import { DialogService } from '../../../../services/common/dialog-service';
import { SatelliteOrder, SatelliteOrderService } from '../../../../services/satellite/satellite-order-service';
import { PriorityOrderCard } from '../../../../options/satellite/priorities/priority-order-card';
import { UiScrollTopButton } from '../../../../shared/elements/ui-scroll-top-button/ui-scroll-top-button';
import { UiBadge } from '../../../../shared/elements/ui-badge/ui-badge';
import { Searcher } from '../../../../shared/components/form-controls/searcher/searcher';
import { SatelliteShell } from '../../../../options/satellite/satellite-shell/satellite-shell';
import { satelliteUuidParam } from '../../../../options/satellite/satellite-shell/satellite-uuid';

type HomeState = { kind: 'idle' | 'loading' | 'error' | 'not-found' } | { kind: 'ready'; satellite: SatelliteSummary };

/** Inicio of a satellite: its real production orders in priority order (GET /satellites/priorities/?satellite=<uuid>, or ?mine=true without UUID in the route). */
@Component({
  selector: 'app-home-satellite',
  imports: [SatelliteShell, PriorityOrderCard, Searcher, UiBadge, UiScrollTopButton],
  templateUrl: './home-satellite.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block h-full' }, // fill <main> so the panel scroller (and its scrollbar) reaches the screen bottom
})
export class HomeSatellite {
  readonly uuid = satelliteUuidParam();
  readonly query = signal('');
  private reload = new BehaviorSubject<void>(undefined);
  private service = inject(SatellitePrioritiesService);
  private orderService = inject(SatelliteOrderService);
  private dialog = inject(DialogService);

  readonly state = toSignal(
    combineLatest([toObservable(this.uuid), this.reload]).pipe(
      // Route UUID wins; without it the satellite is the one linked to the logged-in user.
      switchMap(([uuid]) =>
        (uuid ? this.service.getSatellite(uuid) : this.service.getMySatellite()).pipe(
          map((satellite): HomeState => (satellite ? { kind: 'ready', satellite } : { kind: 'not-found' })),
          catchError(() => of<HomeState>({ kind: 'error' })),
          startWith<HomeState>({ kind: 'loading' }),
        ),
      ),
    ),
    { initialValue: { kind: 'idle' } as HomeState },
  );

  readonly satellite = computed(() => {
    const s = this.state();
    return s.kind === 'ready' ? s.satellite : null;
  });
  readonly satelliteUuid = computed(() => this.satellite()?.public_id ?? null);

  /** Orders in the saved priority sequence (rank = index + 1); the search narrows what is listed, not the ranks. */
  private sequence = computed<SatelliteOrder[]>(() => this.orderService.sequence(this.satellite()?.production_orders ?? []));
  readonly total = computed(() => this.sequence().length);
  readonly orders = computed(() => {
    // Same rule as the mockup: the text is contained in the OP number or in the reference.
    const q = this.query().trim().toLowerCase();
    const all = this.sequence();
    return all.map((item, i) => ({ item, rank: i + 1 })).filter(({ item }) => !q || String(item.documentNumber).includes(q) || item.reference.toLowerCase().includes(q));
  });

  /** Placeholder for actions without logic yet. */
  clicked(): void {
    this.dialog.openToast('Clicked!', 'Esta acción aún no está disponible.', 'check', 2000);
  }

  retry(): void {
    this.reload.next();
  }
}
