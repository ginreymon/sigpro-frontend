import { Component, computed, input } from '@angular/core';
import { UiBadge, BadgeIntent } from '../../../../shared/elements/ui-badge/ui-badge';
import { UiIcon } from '../../../../shared/elements/ui-icon/ui-icon';
import { CutTracking, ErpTpStatus } from '../../../../models/stamping/audit-record';

export type OpApprovalStatus = 'approved' | 'surplus' | 'unaudited' | 'incomplete';

// Display mapping of the ERP TP status sent by the backend — no business logic here.
const ERP_STATUS_VIEW: Record<ErpTpStatus, { intent: BadgeIntent; label: string }> = {
  completed: { intent: 'active', label: 'Completada' },
  in_progress: { intent: 'warning', label: 'En proceso' },
  pending: { intent: 'inactive', label: 'Pendiente' },
  tp_not_found: { intent: 'danger', label: 'TP no encontrada' },
  order_not_found: { intent: 'inactive', label: 'Orden no encontrada' },
  unavailable: { intent: 'inactive', label: 'No disponible' },
};

// Two left-aligned groups: SIGPRO audit status and ERP production status (cut / stamping TP).
@Component({
  selector: 'app-audit-status-summary',
  imports: [UiBadge, UiIcon],
  templateUrl: './audit-status-summary.html',
})
export class AuditStatusSummary {
  readonly opApprovalStatus = input.required<OpApprovalStatus>();
  readonly isConfirmed = input<boolean>(false);
  // Null hides the percentage pill.
  readonly auditedPercent = input<number | null>(null);
  readonly cutTpStatus = input<ErpTpStatus | null | undefined>(undefined);
  readonly stampingTpStatus = input<ErpTpStatus | null | undefined>(undefined);
  // ERP quantities shown next to the badge when the backend sends them.
  readonly cutTracking = input<CutTracking | null | undefined>(undefined);
  readonly stampingTracking = input<CutTracking | null | undefined>(undefined);
  readonly showApproval = input<boolean>(true);
  readonly showErp = input<boolean>(true);
  readonly showLabels = input<boolean>(true);

  protected readonly auditView = computed<{ intent: BadgeIntent; label: string }>(() => {
    const s = this.opApprovalStatus();
    if (s === 'approved') return { intent: 'active', label: 'Completo' };
    if (s === 'surplus') return { intent: 'warning', label: 'Sobrante' };
    return { intent: 'danger', label: 'Faltante' };
  });

  protected readonly cutView = computed(() => this.erpView(this.cutTpStatus(), this.cutTracking()));
  protected readonly stampingView = computed(() => this.erpView(this.stampingTpStatus(), this.stampingTracking()));

  // Missing or unknown values fall back to 'unavailable'.
  private erpView(status: ErpTpStatus | null | undefined, tracking?: CutTracking | null) {
    const known = status != null && status in ERP_STATUS_VIEW;
    const view = ERP_STATUS_VIEW[known ? status : 'unavailable'];
    const unavailable = !known || status === 'unavailable';
    const qty = tracking && tracking.qty_to_execute != null
      ? `${tracking.qty_completed ?? 0}/${tracking.qty_to_execute}`
      : null;
    const hint = unavailable ? 'No se pudo consultar el ERP' : qty ? `${view.label} (${qty})` : view.label;
    return { ...view, hint, qty };
  }
}
