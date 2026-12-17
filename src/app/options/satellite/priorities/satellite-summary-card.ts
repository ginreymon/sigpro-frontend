import { DecimalPipe, UpperCasePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { UiBadge } from '../../../shared/elements/ui-badge/ui-badge';
import { UiIcon } from '../../../shared/elements/ui-icon/ui-icon';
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

/** Satellite card of the priorities page: name, order count and per-status counts with share bars. Links to the satellite's priorities detail. */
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

  share(key: StatusDef['key']): number {
    return statusShare(this.satellite(), key);
  }
}
