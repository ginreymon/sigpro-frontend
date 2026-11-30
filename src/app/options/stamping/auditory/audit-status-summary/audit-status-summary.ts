import { Component, computed, input } from '@angular/core';
import { UiBadge, BadgeIntent } from '../../../../shared/elements/ui-badge/ui-badge';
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
  imports: [UiBadge],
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
  // Stacked layout (side modal): one labelled row per status, sections one under the other.
  readonly stacked = input<boolean>(false);

  protected readonly titleClass = computed(() =>
    this.stacked()
      ? 'text-xs font-semibold uppercase tracking-wide text-slate-500'
      : 'text-[10px] font-semibold uppercase tracking-wide text-slate-400');
  protected readonly labelClass = computed(() => 'text-xs text-slate-500' + (this.stacked() ? ' w-24 shrink-0' : ''));
  protected readonly rowClass = computed(() => (this.stacked() ? 'flex items-center gap-3' : 'contents'));
  protected readonly tpRowClass = computed(() => (this.stacked() ? 'flex items-center gap-3' : 'inline-flex items-center gap-1.5'));
  protected readonly sigproListClass = computed(() =>
    this.stacked() ? 'flex flex-col gap-2' : 'flex flex-wrap items-center gap-1.5 min-w-0');
  protected readonly erpListClass = computed(() =>
    this.stacked() ? 'flex flex-col gap-2' : 'flex flex-wrap items-center gap-x-3 gap-y-1 min-w-0');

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
