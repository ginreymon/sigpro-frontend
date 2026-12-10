import { DecimalPipe, UpperCasePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { PageHeader } from '../../../shared/components/layout/page-header/page-header';
import { CardGridState } from '../../../shared/components/layout/card-grid-state/card-grid-state';
import { Searcher } from '../../../shared/components/form-controls/searcher/searcher';
import { EfficiencySummaryBar, SummaryKpi } from '../../../shared/components/production/widgets/efficiency-summary-bar/efficiency-summary-bar';
import { PanelLayout } from '../../../shared/components/layout/panel-layout/panel-layout';
import { UiBadge } from '../../../shared/elements/ui-badge/ui-badge';
import { UiIcon } from '../../../shared/elements/ui-icon/ui-icon';
import { SatellitePriorityOrder, SatelliteStatistics, SatelliteSummary } from '../../../models/satellite/satellite-priorities';
import { SatellitePrioritiesService } from '../../../services/satellite/satellite-priorities-service';

export interface StatusDef {
  key: keyof Omit<SatelliteStatistics, 'total'>;
  label: string;
  icon: string;
  tone: string; // tinted icon background + text (full literal classes so Tailwind detects them)
  bar: string; // share-bar fill color
  text: string; // status text color, shared by the summary bar KPIs
}

export const STATUSES: StatusDef[] = [
  { key: 'to_send', label: 'Por enviar', icon: 'upload', tone: 'bg-red-50 text-red-700', bar: 'bg-red-500', text: 'text-red-700' },
  { key: 'in_confection', label: 'En confección', icon: 'gears', tone: 'bg-green-50 text-green-700', bar: 'bg-green-500', text: 'text-green-700' },
  { key: 'to_pick_up', label: 'Por recoger', icon: 'truck', tone: 'bg-blue-50 text-blue-700', bar: 'bg-blue-500', text: 'text-blue-700' },
  { key: 'received', label: 'Recibidas', icon: 'circleCheck', tone: 'bg-orange-50 text-orange-700', bar: 'bg-orange-500', text: 'text-orange-700' },
];

const STATUS = Object.fromEntries(STATUSES.map((s) => [s.key, s])) as Record<StatusDef['key'], StatusDef>;

function matchesOrder(o: SatellitePriorityOrder, q: string): boolean {
  return `${o.document_type} ${o.document_number}`.toLowerCase().includes(q) || o.reference.toLowerCase().includes(q);
}

/** Satellite cards, built from GET /satellites/priorities/. Each card links to `/satellites/priorities/:satelliteUuid`. */
@Component({
  selector: 'app-priorities',
  imports: [PanelLayout, EfficiencySummaryBar, PageHeader, CardGridState, Searcher, UiIcon, UiBadge, DecimalPipe, UpperCasePipe, RouterLink],
  templateUrl: './priorities.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Priorities {
  readonly statuses = STATUSES;
  readonly satellites = signal<SatelliteSummary[]>([]);
  readonly loading = signal(true);
  readonly failed = signal(false);
  readonly query = signal('');

  readonly type = signal('');

  /** KPIs of the satellites currently shown, so they follow the search and type filters. */
  readonly kpis = computed<SummaryKpi[]>(() => {
    const shown = this.visible();
    const sum = (key: keyof SatelliteStatistics) => shown.reduce((acc, s) => acc + s.statistics[key], 0);
    return [
      { label: 'Satélites', value: shown.length, color: 'text-brand-600' },
      { label: 'Órdenes', value: sum('total'), color: 'text-slate-800' },
      { label: STATUS.in_confection.label, value: sum('in_confection'), color: STATUS.in_confection.text },
      { label: STATUS.to_pick_up.label, value: sum('to_pick_up'), color: STATUS.to_pick_up.text },
    ];
  });

  /** Distinct production order types across all satellites, for the type filter chips. */
  readonly types = computed(() => [...new Set(this.satellites().flatMap((s) => s.production_orders.map((o) => o.document_type)))].sort());

  /** Filters combine with AND; the query matches the satellite name, order number or product reference. */
  readonly visible = computed(() => {
    const q = this.query().trim().toLowerCase();
    const type = this.type();
    if (!q && !type) return this.satellites();
    return this.satellites().filter((s) => {
      const orders = type ? s.production_orders.filter((o) => o.document_type === type) : s.production_orders;
      if (!q) return orders.length > 0;
      if (s.name.toLowerCase().includes(q)) return !type || orders.length > 0;
      return orders.some((o) => matchesOrder(o, q));
    });
  });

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

  toggleType(type: string): void {
    this.type.update((current) => (current === type ? '' : type));
  }

  share(satellite: SatelliteSummary, key: StatusDef['key']): number {
    const { total } = satellite.statistics;
    return total ? Math.round((satellite.statistics[key] / total) * 100) : 0;
  }
}
