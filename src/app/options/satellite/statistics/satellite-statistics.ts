import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { SatelliteShell } from '../satellite-shell/satellite-shell';
import { STATS } from '../satellite-prototype-data';

interface Kpi {
  title: string;
  big: string;
  sub: string;
  bar: number;
  ok: boolean;
  lines: string[];
}

const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 100);
const fmt = (n: number) => n.toLocaleString('es-CO');

/** Estadísticas of a satellite: monthly capacity, on-time delivery and quality. Prototype with hardcoded data. */
@Component({
  selector: 'app-satellite-statistics',
  imports: [SatelliteShell, DecimalPipe],
  templateUrl: './satellite-statistics.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SatelliteStatistics {
  readonly goal = STATS.goal;
  readonly months = STATS.months;
  readonly onTime = STATS.onTime;
  readonly quality = STATS.quality;

  readonly kpis: Kpi[] = (() => {
    const s = STATS;
    const use = pct(s.assigned, s.capacity);
    const free = s.capacity - s.assigned;
    const ot = s.onTime[s.onTime.length - 1];
    const good = s.registered - s.rejected - s.scrapped;
    const q = pct(good, s.registered);
    return [
      {
        title: 'Capacidad mensual', big: use + '%', sub: 'de la capacidad usada', bar: use, ok: use <= 100,
        lines: [
          `Capacidad asignada: <b>${fmt(s.capacity)} und</b> al mes`,
          `Unidades de las órdenes asignadas: <b>${fmt(s.assigned)} und</b> (${s.orders} órdenes)`,
          free >= 0 ? `Disponible: <b>${fmt(free)} und</b>` : `Excedido: <b>${fmt(-free)} und</b> sobre la capacidad`,
        ],
      },
      {
        title: 'Entrega a tiempo', big: ot + '%', sub: 'de las órdenes entregadas a tiempo', bar: ot, ok: ot >= s.goal.onTime,
        lines: [
          `Meta: <b>${s.goal.onTime}%</b>`,
          `Entregadas a tiempo: <b>${s.onTimeDelivered.ok} de ${s.onTimeDelivered.total}</b> órdenes`,
          ot >= s.goal.onTime ? 'Cumple la meta' : `Faltan <b>${s.goal.onTime - ot} puntos</b> para la meta`,
        ],
      },
      {
        title: 'Calidad', big: q + '%', sub: 'de las unidades sin rechazo ni baja', bar: q, ok: q >= s.goal.quality,
        lines: [
          `Meta: <b>${s.goal.quality}%</b>`,
          `Unidades buenas: <b>${fmt(good)} de ${fmt(s.registered)}</b> registradas`,
          `Rechazos: <b>${fmt(s.rejected)}</b> · Bajas: <b>${fmt(s.scrapped)}</b>`,
        ],
      },
    ];
  })();
}
