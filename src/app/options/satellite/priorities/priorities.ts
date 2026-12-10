import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { PanelLayout } from '../../../shared/components/layout/panel-layout/panel-layout';
import { UiIcon } from '../../../shared/elements/ui-icon/ui-icon';
import { SatelliteStatistics, SatelliteSummary } from '../../../models/satellite/satellite-priorities';
import { SatellitePrioritiesService } from '../../../services/satellite/satellite-priorities-service';

export interface StatusDef {
  key: keyof Omit<SatelliteStatistics, 'total'>;
  label: string;
  icon: string;
  tone: string; // tinted icon background + text (full literal classes so Tailwind detects them)
  bar: string; // share-bar fill color
}

export const STATUSES: StatusDef[] = [
  { key: 'to_send', label: 'Por enviar', icon: 'upload', tone: 'bg-brand-50 text-brand-700', bar: 'bg-slate-400' },
  { key: 'in_confection', label: 'En confección', icon: 'gears', tone: 'bg-brand-50 text-brand-700', bar: 'bg-brand-400' },
  { key: 'to_pick_up', label: 'Por recoger', icon: 'truck', tone: 'bg-brand-50 text-brand-700', bar: 'bg-amber-500' },
  { key: 'received', label: 'Recibidas', icon: 'circleCheck', tone: 'bg-brand-50 text-brand-700', bar: 'bg-green-500' },
];

/** Satellite cards, built from GET /satellites/priorities/. Each card links to `/satellites/priorities/:satelliteUuid`. */
@Component({
  selector: 'app-priorities',
  imports: [PanelLayout, UiIcon, DecimalPipe, RouterLink],
  templateUrl: './priorities.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Priorities {
  readonly statuses = STATUSES;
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
        next: (data) => {
          this.satellites.set(data.satellites);
          this.loading.set(false);
        },
        error: () => {
          this.failed.set(true);
          this.loading.set(false);
        },
      });
  }

  share(satellite: SatelliteSummary, key: StatusDef['key']): number {
    const { total } = satellite.statistics;
    return total ? Math.round((satellite.statistics[key] / total) * 100) : 0;
  }
}
