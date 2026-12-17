/** ISO weekdays a satellite can be visited on (1 = Monday .. 5 = Friday), as the backend stores them. */
export const PICKUP_WEEKDAYS = [
  { value: 1, label: 'Lunes', short: 'Lun' },
  { value: 2, label: 'Martes', short: 'Mar' },
  { value: 3, label: 'Miércoles', short: 'Mié' },
  { value: 4, label: 'Jueves', short: 'Jue' },
  { value: 5, label: 'Viernes', short: 'Vie' },
] as const;

/** Short Spanish names of the given weekdays in week order, e.g. [3, 1] -> "Lun, Mié". */
export function pickupWeekdaysText(days: readonly number[] | null | undefined): string {
  const set = new Set(days ?? []);
  return PICKUP_WEEKDAYS.filter((d) => set.has(d.value)).map((d) => d.short).join(', ');
}
