import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { SatelliteShell } from '../satellite-shell/satellite-shell';
import { DELIVERIES, formatDate } from '../satellite-prototype-data';

/** Entregas confirmadas of a satellite. Prototype with hardcoded data. */
@Component({
  selector: 'app-satellite-deliveries',
  imports: [SatelliteShell, DecimalPipe],
  templateUrl: './satellite-deliveries.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SatelliteDeliveries {
  readonly rows = DELIVERIES;
  readonly date = formatDate;
}
