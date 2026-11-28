// Single rule for which ERP order states (t850.f850_ind_estado) a user may open, shared by the manual
// order search and by direct URL loading so both entry points always agree.
// SHOW_ALL_PRODUCTION_ORDERS = true -> every state; false -> only 1 (planned) and 2 (released).
export const ORDER_NOT_ALLOWED_MESSAGE =
  'La OP no está disponible: su estado en el ERP no permite consultarla ni auditarla.';

export function isOrderStatusAllowed(status: number | null | undefined, showAll: boolean): boolean {
  return showAll || status === 1 || status === 2;
}

// Raised when an order exists but its state is not allowed, so callers can tell it apart from "not found".
export class OrderNotAllowedError extends Error {
  constructor() {
    super(ORDER_NOT_ALLOWED_MESSAGE);
    this.name = 'OrderNotAllowedError';
  }
}
