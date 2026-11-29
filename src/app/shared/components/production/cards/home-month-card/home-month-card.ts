import { Component, Input, OnChanges, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { Subscription } from 'rxjs';
import { UiIcon } from '../../../../elements/ui-icon/ui-icon';
import { AppConfigService } from '../../../../../services/core/app-config-service';
import { ModuleProductivityService } from '../../../../../common/interfaces/module-productivity-service';
import { currentMonthLabel, currentMonthRange } from '../../../../../common/functions/date-utils';
import { aggregateMonthlyEfficiency } from '../../../../../common/functions/module-efficiency-aggregate';
import { efficiencyTextColor, efficiencyTier, EfficiencyTier } from '../../../../../common/functions/efficiency-color';

const BAR_COLORS: Record<EfficiencyTier, string> = {
  high: 'bg-green-600',
  mid: 'bg-amber-500',
  low: 'bg-red-600',
  inactive: 'bg-gray-300',
};

/**
 * "Eficiencia mensual" section of the process homes. Independent from the active session: with a
 * module it shows that module, without one it shows every module.
 */
@Component({
  selector: 'app-home-month-card',
  imports: [UiIcon],
  host: { class: 'block' },
  templateUrl: './home-month-card.html',
})
export class HomeMonthCard implements OnInit, OnChanges, OnDestroy {
  @Input({ required: true }) service!: ModuleProductivityService;
  /** Module of the active session; null/undefined = all modules. */
  @Input() moduleId: number | null | undefined = null;
  /** Parent finished resolving the session (so moduleId is final). */
  @Input() ready = false;

  private appConfig = inject(AppConfigService);
  private loadedKey: number | null = null;
  private request?: Subscription;

  readonly monthLabel = currentMonthLabel();
  readonly loading = signal(true);
  readonly error = signal(false);
  private readonly configLoaded = signal(false);
  readonly efficiency = signal(0);
  readonly completed = signal(0);
  /** Sum of the shifts' unit targets in the month; 0 when the backend sends none. */
  readonly target = signal(0);
  readonly daysWithData = signal(0);

  readonly hasData = computed(() => this.daysWithData() > 0);
  /** Expected efficiency: the configured "high" limit. */
  readonly expected = computed(() => (this.configLoaded() ? this.appConfig.highEfficiencyLimit : null));
  readonly achievement = computed(() => (this.target() > 0 ? Math.round((this.completed() / this.target()) * 100) : null));
  readonly efficiencyClass = computed(() => {
    if (!this.configLoaded() || !this.hasData()) return 'text-slate-500';
    return efficiencyTextColor(this.efficiency(), this.appConfig.highEfficiencyLimit, this.appConfig.lowEfficiencyLimit);
  });
  readonly barClass = computed(() => {
    if (!this.configLoaded() || !this.hasData()) return BAR_COLORS.inactive;
    return BAR_COLORS[efficiencyTier(this.efficiency(), this.appConfig.highEfficiencyLimit, this.appConfig.lowEfficiencyLimit)];
  });
  readonly barWidth = computed(() => Math.min(100, Math.max(0, this.efficiency())));
  readonly markerLeft = computed(() => Math.min(100, Math.max(0, this.expected() ?? 0)));

  // Plain getter: moduleId is a plain @Input, so a computed() would cache a stale value.
  get scopeText(): string {
    return this.moduleId ? 'Promedio de su módulo en el mes.' : 'Promedio de todos los módulos en el mes.';
  }

  ngOnInit(): void {
    this.appConfig.load().subscribe(() => this.configLoaded.set(true));
  }

  ngOnChanges(): void {
    const key = this.moduleId ?? 0;
    if (!this.ready || this.loadedKey === key) return;
    this.loadedKey = key;
    this.loading.set(true);
    this.error.set(false);

    const { startDate, endDate } = currentMonthRange();
    this.request?.unsubscribe(); // drop a late response for a previous module
    this.request = this.service.getModuleEfficiency(startDate, endDate, this.moduleId ?? undefined).subscribe({
      next: (rows) => {
        const list = rows ?? [];
        const { efficiency, completed } = aggregateMonthlyEfficiency(list);
        this.efficiency.set(efficiency);
        // Quantities are whole units: rounding drops floating-point noise from the sums (e.g. 129441.40000000002).
        this.completed.set(Math.round(completed));
        this.target.set(Math.round(list.reduce((sum, r) => sum + (r.unit_target ?? 0), 0)));
        this.daysWithData.set(list.filter(r => (r.efficiency ?? 0) > 0).length);
        this.loading.set(false);
      },
      error: () => {
        this.efficiency.set(0);
        this.completed.set(0);
        this.target.set(0);
        this.daysWithData.set(0);
        this.error.set(true);
        this.loading.set(false);
      },
    });
  }

  ngOnDestroy(): void {
    this.request?.unsubscribe();
  }
}
