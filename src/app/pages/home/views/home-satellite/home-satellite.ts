import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { EMPTY, Subject, catchError, combineLatest, distinctUntilChanged, exhaustMap, filter, fromEvent, map, merge, of, startWith, switchMap, take, tap, timer } from 'rxjs';
import { SatelliteSummary } from '../../../../models/satellite/satellite-priorities';
import { SatellitePrioritiesService } from '../../../../services/satellite/satellite-priorities-service';
import { DialogService } from '../../../../services/common/dialog-service';
import { SatelliteOrder, SatelliteOrderService } from '../../../../services/satellite/satellite-order-service';
import { PriorityOrderCard } from '../../../../options/satellite/priorities/priority-order-card';
import { UiScrollTopButton } from '../../../../shared/elements/ui-scroll-top-button/ui-scroll-top-button';
import { UiBadge } from '../../../../shared/elements/ui-badge/ui-badge';
import { Searcher } from '../../../../shared/components/form-controls/searcher/searcher';
import { SatelliteShell } from '../../../../options/satellite/satellite-shell/satellite-shell';
import { UiSelect } from '../../../../shared/elements/ui-select/ui-select';
import { satelliteUuidParam } from '../../../../options/satellite/satellite-shell/satellite-uuid';

type HomeState = { kind: 'idle' | 'loading' | 'error' | 'not-found' } | { kind: 'ready'; satellite: SatelliteSummary };

/** Refresh period: orders change rarely, so a few seconds keeps the view near the administrator's without taxing battery or server. */
const POLL_MS = 4000;

/** Same state when both are ready with identical payload, so signals (and the UI) only update on real changes. */
const sameState = (a: HomeState, b: HomeState): boolean =>
  a.kind === b.kind && (a.kind !== 'ready' || JSON.stringify(a.satellite) === JSON.stringify((b as typeof a).satellite));

/** Inicio of a satellite: its real production orders in priority order (GET /satellites/priorities/?satellite=<uuid>, or ?mine=true without UUID in the route). */
@Component({
  selector: 'app-home-satellite',
  imports: [FormsModule, SatelliteShell, UiSelect, PriorityOrderCard, Searcher, UiBadge, UiScrollTopButton],
  templateUrl: './home-satellite.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HomeSatellite {
  readonly uuid = satelliteUuidParam();
  readonly query = signal('');
  private reload = new Subject<void>();
  private service = inject(SatellitePrioritiesService);
  private orderService = inject(SatelliteOrderService);
  private dialog = inject(DialogService);
  private router = inject(Router);

  readonly state = signal<HomeState>({ kind: 'idle' }, { equal: sameState });

  constructor() {
    const visible$ = fromEvent(document, 'visibilitychange').pipe(
      map(() => !document.hidden),
      startWith(!document.hidden),
      distinctUntilChanged(),
    );
    // One loop only: switchMap restarts it on route UUID change or tab visibility change (immediate fetch when
    // visible again), exhaustMap drops ticks while a request is in flight, and a hidden tab runs no timer at all.
    combineLatest([toObservable(this.uuid).pipe(tap(() => this.state.set({ kind: 'loading' }))), visible$])
      .pipe(
        switchMap(([uuid, visible]) =>
          visible
            ? merge(
                timer(0, POLL_MS).pipe(filter((i) => i === 0 || this.state().kind !== 'not-found')),
                this.reload,
              ).pipe(exhaustMap(() => this.fetch(uuid)))
            : EMPTY,
        ),
        takeUntilDestroyed(),
      )
      .subscribe((next) => this.state.set(next));
  }

  /** Route UUID wins; without it the satellite is the one linked to the logged-in user. A failed refresh keeps the data on screen. */
  private fetch(uuid: string | null) {
    return (uuid ? this.service.getSatellite(uuid) : this.service.getMySatellite()).pipe(
      map((satellite): HomeState => (satellite ? { kind: 'ready', satellite } : { kind: 'not-found' })),
      catchError(() => of<HomeState>(this.state().kind === 'ready' ? this.state() : { kind: 'error' })),
    );
  }

  readonly satellite = computed(() => {
    const s = this.state();
    return s.kind === 'ready' ? s.satellite : null;
  });
  readonly satelliteUuid = computed(() => this.satellite()?.public_id ?? null);

  /** Administrator mode: a satellite chosen in the URL, or the user has none of their own, so a satellite is picked from a list. */
  readonly picking = computed(() => !!this.uuid() || this.state().kind === 'not-found');
  /** Every satellite, loaded once the first time the selector is needed. */
  readonly satellites = toSignal(
    toObservable(this.picking).pipe(
      filter(Boolean),
      take(1),
      switchMap(() => this.service.getPriorities().pipe(map((d) => d.satellites), catchError(() => of<SatelliteSummary[]>([])))),
    ),
    { initialValue: [] as SatelliteSummary[] },
  );
  /** Route UUID as the list spells it, so the <select> finds the matching option whatever the casing. */
  readonly selectedUuid = computed(() => this.satellites().find((s) => s.public_id.toLowerCase() === this.uuid()?.toLowerCase())?.public_id ?? null);

  selectSatellite(satellite: SatelliteSummary | undefined): void {
    this.router.navigate(satellite ? ['/satellites/home', satellite.public_id] : ['/satellites/home']);
  }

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
    this.state.set({ kind: 'loading' });
    this.reload.next();
  }
}
