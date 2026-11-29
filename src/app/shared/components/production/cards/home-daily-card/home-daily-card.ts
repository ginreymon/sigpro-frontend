import { Component, computed, input } from '@angular/core';
import { UpperCasePipe } from '@angular/common';
import { UiIcon } from '../../../../elements/ui-icon/ui-icon';
import { WorkShiftCard } from '../../../../../common/interfaces/work-shift-card';
import { efficiencyTextColor } from '../../../../../common/functions/efficiency-color';

/**
 * "Eficiencia diaria y meta" section of the process homes. Purely presentational: it lays out the
 * cards already computed by the shift summary (nothing is calculated here except display percentages).
 */
@Component({
  selector: 'app-home-daily-card',
  imports: [UiIcon, UpperCasePipe],
  host: { class: 'block' },
  templateUrl: './home-daily-card.html',
})
export class HomeDailyCard {
  readonly cards = input<WorkShiftCard[]>([]);
  /** Whole section as skeleton (the session is still being resolved). */
  readonly loading = input(false);
  /** Only the summary numbers are pending. */
  readonly summaryLoading = input(false);

  private card(title: string): WorkShiftCard | undefined {
    return this.cards().find((c) => c.title.trim() === title);
  }

  private numeric(title: string, wholeUnits = true): number | null {
    const data = this.card(title)?.data;
    if (typeof data !== 'number') return null;
    // Quantities are whole units; rounding drops floating-point noise. Efficiency keeps its decimals.
    return wholeUnits ? Math.round(data) : data;
  }

  readonly module = computed(() => String(this.card('Módulo')?.data ?? ''));
  readonly shift = computed(() => String(this.card('Turno')?.data ?? ''));
  readonly headcount = computed(() => String(this.card('Encomendados')?.data ?? '—'));

  readonly target = computed(() => this.numeric('Meta'));
  readonly accumulated = computed(() => this.numeric('Acumuladas'));
  readonly scrapAndBalances = computed(() => this.numeric('Bajas y saldos'));
  readonly efficiency = computed(() => this.numeric('Eficiencia', false));

  readonly hasTarget = computed(() => (this.target() ?? 0) > 0);
  readonly progress = computed(() => {
    const t = this.target();
    const a = this.accumulated();
    return t && t > 0 && a !== null ? Math.min(100, Math.round((a / t) * 100)) : 0;
  });
  readonly remaining = computed(() => {
    const t = this.target();
    const a = this.accumulated();
    return t !== null && a !== null && t > a ? t - a : 0;
  });
  readonly surplus = computed(() => {
    const t = this.target();
    const a = this.accumulated();
    return t !== null && t > 0 && a !== null && a > t ? a - t : 0;
  });
  readonly reached = computed(() => this.hasTarget() && this.remaining() === 0);

  readonly efficiencyClass = computed(() => {
    const t = this.card('Eficiencia')?.thresholds;
    return t ? efficiencyTextColor(this.efficiency(), t.green, t.red) : 'text-gray-700';
  });
}
