import { ChangeDetectionStrategy, Component, DestroyRef, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { SatelliteSummary } from '../../../models/satellite/satellite-priorities';
import { SatellitePrioritiesService } from '../../../services/satellite/satellite-priorities-service';

/** Lets the user choose the satellite when a satellite page is opened without a satellite UUID. */
@Component({
  selector: 'app-satellite-picker',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <p class="mb-3 text-sm text-slate-600">Selecciona un satélite para continuar.</p>
    @if (loading()) {
      <div class="flex flex-col gap-2" role="status" aria-label="Cargando satélites">
        @for (n of [1, 2, 3]; track n) {
          <div class="h-16 skeleton rounded-xl"></div>
        }
      </div>
    } @else if (failed()) {
      <div class="flex flex-col items-center gap-2 py-10 text-sm text-slate-600">
        <p>No se pudieron cargar los satélites.</p>
        <button title="Reintentar la carga" type="button" class="btn-link" (click)="load()">Reintentar</button>
      </div>
    } @else if (satellites().length === 0) {
      <p class="py-10 text-center text-sm text-slate-500">No hay satélites disponibles.</p>
    } @else {
      <ul class="flex flex-col gap-2">
        @for (s of satellites(); track s.public_id) {
          <li>
            <a
              [routerLink]="['/satellites', section(), s.public_id]"
              class="flex min-h-14 items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 outline-none transition-shadow hover:shadow-md focus-visible:ring-2 focus-visible:ring-brand-200">
              <span class="min-w-0 truncate text-sm font-semibold text-slate-800">{{ s.name }}</span>
              <span class="shrink-0 text-xs tabular-nums text-slate-500">{{ s.statistics.total }} OP</span>
            </a>
          </li>
        }
      </ul>
    }
  `,
})
export class SatellitePicker {
  readonly section = input.required<string>();
  readonly satellites = signal<SatelliteSummary[]>([]);
  readonly loading = signal(true);
  readonly failed = signal(false);

  private service = inject(SatellitePrioritiesService);
  private destroyRef = inject(DestroyRef);

  constructor() {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.failed.set(false);
    this.service
      .getPriorities()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (d) => {
          this.satellites.set(d.satellites);
          this.loading.set(false);
        },
        error: () => {
          this.failed.set(true);
          this.loading.set(false);
        },
      });
  }
}
