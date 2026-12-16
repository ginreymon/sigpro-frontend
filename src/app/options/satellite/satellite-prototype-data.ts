// Hardcoded sample data for the satellite prototype views (Estadísticas, Entregas, Documentos).
// Illustrative only: replace with backend data once those endpoints exist.

export const STATS = {
  capacity: 9000, // units per month assigned to the satellite
  assigned: 6840, // units of the orders currently assigned
  orders: 18,
  goal: { onTime: 95, quality: 97 },
  onTimeDelivered: { ok: 47, total: 50 },
  registered: 5120,
  rejected: 96,
  scrapped: 40,
  months: ['Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'],
  onTime: [92, 94, 96, 93, 95, 94],
  quality: [98, 97, 97, 96, 98, 97],
};

export interface DeliveryRow {
  op: number;
  reference: string;
  name: string;
  confirmedAt: string; // ISO date
  deliveries: number;
  units: number;
}

export const DELIVERIES: DeliveryRow[] = [
  { op: 48213, reference: 'CAM-0412 Camiseta polo', name: 'Polo clásico', confirmedAt: '2026-12-14', deliveries: 2, units: 640 },
  { op: 48177, reference: 'PAN-0230 Pantalón drill', name: 'Pantalón drill', confirmedAt: '2026-12-11', deliveries: 1, units: 420 },
  { op: 48102, reference: 'CHA-0087 Chaqueta térmica', name: 'Chaqueta térmica', confirmedAt: '2026-12-09', deliveries: 3, units: 880 },
  { op: 47990, reference: 'CAM-0399 Camisa oxford', name: 'Camisa oxford', confirmedAt: '2026-12-03', deliveries: 1, units: 360 },
];

export interface DocumentRow {
  op: number;
  reference: string;
  number: string;
}

export const DOCUMENTS: DocumentRow[] = [
  { op: 48177, reference: 'PAN-0230 Pantalón drill', number: 'ENT-48177-0001' },
  { op: 48102, reference: 'CHA-0087 Chaqueta térmica', number: 'ENT-48102-0002' },
  { op: 47990, reference: 'CAM-0399 Camisa oxford', number: 'ENT-47990-0001' },
];

/** Formats an ISO date as "14 dic 2026" (es-CO). */
export function formatDate(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('es-CO', { day: '2-digit', month: 'short', year: 'numeric' });
}
