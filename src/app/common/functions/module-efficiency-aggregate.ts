import { ModuleEfficiencyRow } from '../../models/production/module-efficiency-row';

export interface MonthlyEfficiencySummary {
  efficiency: number;
  completed: number;
}

const COLOMBIA_OFFSET_MS = 5 * 3600 * 1000; // UTC-5, no DST

/**
 * Distinct worked days: rows with efficiency > 0 grouped by the Colombia-local date of
 * `shift_start_utc`, so several shifts/modules/records of one day count once.
 */
export function countWorkedDays(rows: ModuleEfficiencyRow[]): number {
  const days = new Set<string>();
  for (const r of rows) {
    if ((r.efficiency ?? 0) <= 0) continue;
    const ms = Date.parse(r.shift_start_utc);
    days.add(Number.isNaN(ms) ? String(r.period_start ?? '').slice(0, 10) : new Date(ms - COLOMBIA_OFFSET_MS).toISOString().slice(0, 10));
  }
  return days.size;
}

/**
 * Días sin registros o en cero no cuentan para el promedio de eficiencia.
 */
export function aggregateMonthlyEfficiency(rows: ModuleEfficiencyRow[]): MonthlyEfficiencySummary {
  const withData = rows.filter((r) => (r.efficiency ?? 0) > 0);
  const avg = withData.length
    ? withData.reduce((sum, r) => sum + r.efficiency, 0) / withData.length
    : 0;

  return {
    efficiency: Math.round(avg * 100) / 100,
    completed: rows.reduce((sum, r) => sum + (r.total_completed ?? 0), 0),
  };
}
