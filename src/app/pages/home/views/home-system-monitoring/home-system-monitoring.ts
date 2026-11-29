import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { MenuService } from '../../../../services/core/menu-service';
import { SystemMonitoringService } from '../../../../services/system-monitoring/system-monitoring-service';
import {
  MonitoringDiagnostics,
  MonitoringSummary,
  ServiceStatus,
  SiesaCheckResult,
} from '../../../../models/system-monitoring/system-monitoring';
import { BadgeIntent, UiBadge } from '../../../../shared/elements/ui-badge/ui-badge';
import { UiButton } from '../../../../shared/elements/ui-button/ui-button';
import { UiIcon } from '../../../../shared/elements/ui-icon/ui-icon';

const POLL_MS = 60_000;
const DIAGNOSTICS_OPTION = 'admin/system-diagnostics';

const STATUS_VIEW: Record<ServiceStatus, { intent: BadgeIntent; label: string; headline: string; dot: string; soft: string; tint: string }> = {
  ok: { intent: 'active', label: 'Operativo', headline: 'Sistema operativo', dot: 'bg-green-500', soft: 'bg-green-100', tint: 'bg-green-50 border-green-200' },
  warn: { intent: 'warning', label: 'Degradado', headline: 'Sistema degradado', dot: 'bg-amber-500', soft: 'bg-amber-100', tint: 'bg-amber-50 border-amber-200' },
  down: { intent: 'danger', label: 'Caído', headline: 'Sistema con fallas', dot: 'bg-red-500', soft: 'bg-red-100', tint: 'bg-red-50 border-red-200' },
  unknown: { intent: 'inactive', label: 'Sin datos', headline: 'Sin datos suficientes', dot: 'bg-gray-400', soft: 'bg-gray-100', tint: 'bg-slate-50 border-slate-200' },
};

interface AreaConfigLink {
  area: string; // production area shown as the group header
  label: string;
  option: string; // "module/option", shown only when the role has it
  iconName: string;
}

// To add a production area or one of its configuration pages, add one entry here.
const AREA_CONFIGS: AreaConfigLink[] = [
  { area: 'Confección', label: 'Configuración de confección', option: 'production/sewing-config', iconName: 'gears' },
  { area: 'Confección', label: 'SAM de confección', option: 'admin/sewing-sam', iconName: 'gear' },
  { area: 'Estampación', label: 'Configuración de máquinas', option: 'stamping/machines-config', iconName: 'gears' },
  { area: 'Estampación', label: 'SAM de estampación', option: 'admin/stamping-sam', iconName: 'gear' },
];

@Component({
  selector: 'app-home-system-monitoring',
  imports: [DatePipe, DecimalPipe, RouterLink, UiBadge, UiButton, UiIcon],
  templateUrl: './home-system-monitoring.html',
  styleUrl: './home-system-monitoring.css',
})
export class HomeSystemMonitoring implements OnInit {
  private monitoring = inject(SystemMonitoringService);
  private destroyRef = inject(DestroyRef);
  private summarySeq = 0;
  private menu = toSignal(inject(MenuService).menu$, { initialValue: null });

  readonly summary = signal<MonitoringSummary | null>(null);
  readonly diagnostics = signal<MonitoringDiagnostics | null>(null);
  /** The technical diagnostics request failed (shown instead of an endless skeleton). */
  readonly diagnosticsFailed = signal(false);
  readonly loading = signal(true);
  readonly failed = signal(false);
  readonly updatedAt = signal<Date | null>(null);
  readonly siesaChecking = signal(false);
  readonly siesaCheck = signal<SiesaCheckResult | null>(null);

  private optionKeys = computed(
    () =>
      new Set(
        (this.menu() ?? []).flatMap((m) => (m.options ?? []).map((o) => `${m.url}/${o.url}`.toLowerCase())),
      ),
  );
  readonly canDiagnose = computed(() => this.optionKeys().has(DIAGNOSTICS_OPTION));
  /** Allowed configuration links grouped by production area, in declaration order. */
  readonly areaGroups = computed(() => {
    const groups = new Map<string, (AreaConfigLink & { route: string })[]>();
    for (const l of AREA_CONFIGS) {
      if (!this.optionKeys().has(l.option)) continue;
      groups.set(l.area, [...(groups.get(l.area) ?? []), { ...l, route: `/${l.option}` }]);
    }
    return [...groups].map(([area, links]) => ({ area, links }));
  });

  ngOnInit(): void {
    this.load();
    const timer = setInterval(() => !document.hidden && this.load(true), POLL_MS);
    this.destroyRef.onDestroy(() => clearInterval(timer));
  }

  load(silent = false): void {
    if (!silent) this.loading.set(true);
    const seq = ++this.summarySeq;
    this.monitoring
      .getSummary()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (s) => {
          if (seq !== this.summarySeq) return; // a newer request superseded this one
          this.summary.set(s);
          this.failed.set(false);
          this.updatedAt.set(new Date());
          this.loading.set(false);
        },
        error: () => {
          if (seq !== this.summarySeq) return;
          this.failed.set(true);
          this.loading.set(false);
        },
      });

    if (this.canDiagnose()) {
      this.monitoring
        .getDiagnostics()
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: (d) => {
            this.diagnostics.set(d);
            this.diagnosticsFailed.set(false);
          },
          error: () => {
            this.diagnostics.set(null);
            this.diagnosticsFailed.set(true);
          },
        });
    }
  }

  checkSiesa(): void {
    this.siesaChecking.set(true);
    this.monitoring
      .checkSiesa()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (r) => {
          this.siesaCheck.set(r);
          this.siesaChecking.set(false);
          this.load(true);
        },
        error: () => {
          this.siesaCheck.set({ status: 'unknown' }); // request failed: the probe did not run, SIESA state is not known
          this.siesaChecking.set(false);
        },
      });
  }

  view(status: ServiceStatus) {
    return STATUS_VIEW[status];
  }

  /** Backend sends epoch seconds; DatePipe needs milliseconds. */
  ms(seconds: number): number {
    return seconds * 1000;
  }

  uptime(seconds: number): string {
    const d = Math.floor(seconds / 86400);
    const h = Math.floor((seconds % 86400) / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    return d ? `${d} d ${h} h` : h ? `${h} h ${m} min` : `${m} min`;
  }

  meterClass(percent: number): string {
    return percent >= 90 ? 'bg-red-500' : percent >= 75 ? 'bg-amber-500' : 'bg-green-500';
  }
}
