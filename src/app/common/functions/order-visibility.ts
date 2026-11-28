import { HttpErrorResponse } from '@angular/common/http';

// Single rule for which ERP order states (t850.f850_ind_estado) a user may open, shared by the manual
// order search and by direct URL loading so both entry points always agree.
// SHOW_ALL_PRODUCTION_ORDERS = true -> every state; false -> only 1 (planned) and 2 (released).
export function isOrderStatusAllowed(status: number | null | undefined, showAll: boolean): boolean {
  return showAll || status === 1 || status === 2;
}

export const orderLabel = (docType: string | null | undefined, docNumber: number | string): string =>
  `${docType || 'OP'} ${docNumber}`;

export function statusNotAllowedMessage(label: string, status: number | string | null | undefined, showAll: boolean): string {
  if (status == null) return `La ${label} no está disponible para auditoría porque no se pudo determinar su estado en el ERP.`;
  return showAll
    ? `La ${label} existe en el ERP con estado ${status}, pero el sistema no pudo habilitar su consulta. Contacta a soporte.`
    : `La ${label} no está disponible para auditoría porque su estado actual en el ERP es ${status}. Solo se permiten órdenes en estado 1 o 2.`;
}

export const notFoundMessage = (label: string): string =>
  `La ${label} no existe en el ERP. Verifica el número de orden e inténtalo nuevamente.`;

export const technicalErrorMessage = (label: string): string =>
  `No se pudo consultar la ${label} por un error técnico. Inténtalo de nuevo y, si persiste, contacta a soporte.`;

// Raised when an order was loaded but its state is not allowed, so callers can tell it apart from "not found".
export class OrderNotAllowedError extends Error {
  constructor(label: string, status: number | null | undefined, showAll: boolean) {
    super(statusNotAllowedMessage(label, status, showAll));
    this.name = 'OrderNotAllowedError';
  }
}

// Message for any failure loading an order. Only a coded 404 from the backend is "not found" / "restricted state";
// anything else (network, 5xx, unknown 404) is reported as a technical error, never as a missing order.
export function orderErrorMessage(err: unknown, docType: string | null | undefined, docNumber: number | string, showAll: boolean): string {
  if (err instanceof OrderNotAllowedError) return err.message;
  const label = orderLabel(docType, docNumber);
  if (err instanceof HttpErrorResponse && err.status === 404) {
    const body = err.error;
    if (body?.code === 'order_not_found') return notFoundMessage(label);
    if (body?.code === 'order_status_not_allowed') return statusNotAllowedMessage(label, body.erp_status, showAll);
  }
  return technicalErrorMessage(label);
}
