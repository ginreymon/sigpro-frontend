import { DecimalPipe, UpperCasePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, input, linkedSignal, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { UiBadge } from '../../../shared/elements/ui-badge/ui-badge';
import { UiIcon } from '../../../shared/elements/ui-icon/ui-icon';
import { PICKUP_WEEKDAYS } from '../../../common/functions/pickup-weekdays';
import { DialogService } from '../../../services/common/dialog-service';
import { SatellitePrioritiesService } from '../../../services/satellite/satellite-priorities-service';
import { SatelliteStatistics, SatelliteSummary } from '../../../models/satellite/satellite-priorities';

export interface StatusDef {
  key: keyof Omit<SatelliteStatistics, 'total'>;
  label: string;
  icon: string;
  tone: string; // tinted icon background + text (full literal classes so Tailwind detects them)
  bar: string; // share-bar fill color
  text: string; // status text color, shared by the summary bar KPIs
}

export const STATUSES: StatusDef[] = [
  { key: 'to_send', label: 'Por enviar', icon: 'upload', tone: 'bg-red-50 text-danger', bar: 'bg-red-500', text: 'text-danger' },
  { key: 'in_confection', label: 'En confección', icon: 'gears', tone: 'bg-green-50 text-success', bar: 'bg-green-500', text: 'text-success' },
  { key: 'to_pick_up', label: 'Por recoger', icon: 'truck', tone: 'bg-blue-50 text-blue-700', bar: 'bg-blue-500', text: 'text-blue-700' },
  { key: 'received', label: 'Recibidas', icon: 'circleCheck', tone: 'bg-orange-50 text-orange-700', bar: 'bg-orange-500', text: 'text-orange-700' },
];

/** Percentage (0-100) of the satellite's orders in the given status; 0 when it has no orders. */
export function statusShare(satellite: SatelliteSummary, key: StatusDef['key']): number {
  const { total } = satellite.statistics;
  return total ? Math.round((satellite.statistics[key] / total) * 100) : 0;
}

/** Satellite card of the priorities page: name, weekday pickup chips (saved on click), order count and per-status counts with share bars. The name links to the satellite's priorities detail. */
@Component({
  selector: 'app-satellite-summary-card',
  imports: [DecimalPipe, UpperCasePipe, RouterLink, UiBadge, UiIcon],
  templateUrl: './satellite-summary-card.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block h-full' },
})
export class SatelliteSummaryCard {
  readonly satellite = input.required<SatelliteSummary>();
  readonly statuses = STATUSES;
  readonly weekdays = PICKUP_WEEKDAYS;
  private service = inject(SatellitePrioritiesService);
  private dialog = inject(DialogService);

  /** Pickup days shown; follows the input and is updated optimistically on click. */
  private days = linkedSignal(() => this.satellite().pickup_weekdays ?? []);
  readonly savingDays = signal(false);

  isPickupDay(day: number): boolean {
    return this.days().includes(day);
  }

  togglePickupDay(day: number): void {
    const previous = this.days();
    const next = previous.includes(day) ? previous.filter((d) => d !== day) : [...previous, day].sort();
    this.days.set(next);
    this.savingDays.set(true);
    this.service.setPickupDays(this.satellite().public_id, next).subscribe({
      next: ({ pickup_weekdays }) => {
        this.days.set(pickup_weekdays);
        this.savingDays.set(false);
      },
      error: () => {
        this.days.set(previous);
        this.savingDays.set(false);
        this.dialog.openToast('No se guardó', 'No se pudieron guardar los días de recogida.', 'fail', 3000);
      },
    });
  }

  share(key: StatusDef['key']): number {
    return statusShare(this.satellite(), key);
  }
}
