import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { BehaviorSubject, catchError, combineLatest, map, of, startWith, switchMap } from 'rxjs';
import { WorkSpaceLayout } from '../../../layouts/work-space-layout/work-space-layout';
import { SatelliteSummary } from '../../../models/satellite/satellite-priorities';
import { SatellitePrioritiesService } from '../../../services/satellite/satellite-priorities-service';
import { UiIcon } from '../../../shared/elements/ui-icon/ui-icon';
import { PriorityOrderList } from '../priorities/priority-order-list';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type DetailState =
  | { kind: 'loading' }
  | { kind: 'invalid' } // malformed UUID in the URL: no request is made
  | { kind: 'error' }
  | { kind: 'not-found' }
  | { kind: 'ready'; satellite: SatelliteSummary };

/**
 * Detail of one satellite at `/satellites/priorities/:satelliteUuid`. The UUID is the only input: the satellite is
 * requested from the backend by UUID (`?satellite=`), so direct access and refresh work without navigation state.
 */
@Component({
  selector: 'app-satellite-priorities-detail',
  imports: [WorkSpaceLayout, UiIcon, DecimalPipe, RouterLink, PriorityOrderList],
  templateUrl: './satellite-priorities-detail.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SatellitePrioritiesDetail {
  readonly state = signal<DetailState>({ kind: 'loading' });
  readonly collapsed = signal(false); // hides the title block and the search to give the list more room

  private reload = new BehaviorSubject<void>(undefined);
  private route = inject(ActivatedRoute);
  private service = inject(SatellitePrioritiesService);
  private destroyRef = inject(DestroyRef);

  readonly readySatellite = computed(() => {
    const s = this.state();
    return s.kind === 'ready' ? s.satellite : null;
  });

  constructor() {
    combineLatest([this.route.paramMap, this.reload])
      .pipe(
        map(([params]) => (params.get('satelliteUuid') ?? '').trim()),
        switchMap((uuid) => this.resolve(uuid)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((state) => this.state.set(state));
  }

  toggleCollapsed(): void {
    this.collapsed.update((c) => !c);
  }

  retry(): void {
    this.reload.next();
  }

  private resolve(uuid: string) {
    if (!UUID_RE.test(uuid)) return of<DetailState>({ kind: 'invalid' });
    return this.service.getSatellite(uuid).pipe(
      map((satellite): DetailState => (satellite ? { kind: 'ready', satellite } : { kind: 'not-found' })),
      catchError(() => of<DetailState>({ kind: 'error' })),
      startWith<DetailState>({ kind: 'loading' }),
    );
  }
}
