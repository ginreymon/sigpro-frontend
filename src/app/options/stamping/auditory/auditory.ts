import { Component, computed, inject, signal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { catchError, finalize, forkJoin, Observable, of, switchMap, tap, throwError } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { WorkSpaceLayout } from '../../../layouts/work-space-layout/work-space-layout';
import { UiTabs, TabItem } from '../../../shared/elements/ui-tabs/ui-tabs';
import { UiIcon } from '../../../shared/elements/ui-icon/ui-icon';
import { OrderHeader } from '../../../shared/components/production/cards/order-header/order-header';
import { OrderSkuAuditTable, OpColorRow } from '../../../shared/components/production/tables/order-sku-audit-table/order-sku-audit-table';
import { OrderSearcher } from '../../../shared/components/production/widgets/order-searcher/order-searcher';
import { DataTable } from '../../../shared/components/table/data-table/data-table';
import { BaseProductionOrderPage } from '../../../common/classes/base-production-order-page';
import { ProductionOrder } from '../../../models/production/production-order';
import { UiButton } from '../../../shared/elements/ui-button/ui-button';
import { AuditStatusSummary, OpApprovalStatus } from './audit-status-summary/audit-status-summary';
import { UiBadge, BadgeIntent } from '../../../shared/elements/ui-badge/ui-badge';
import { SideModalLayout } from '../../../shared/components/layout/side-modal-layout/side-modal-layout';
import { Metadata } from '../../../shared/components/widgets/metadata/metadata';
import { AuditQuantityModal, AuditedColorQuantity, calculateMeterRange } from '../../../shared/components/production/modals/audit-quantity-modal/audit-quantity-modal';
import { AuditQuantityModalService } from '../../../services/common/audit-quantity-modal-service';
import { DialogService } from '../../../services/common/dialog-service';
import { AuditRecordService } from '../../../services/stamping/audit-record-service';
import { AuditRecord, AuditRecordBulkPayload, AuditedOpSummary, AuditStatus } from '../../../models/stamping/audit-record';
import { OPStampingService } from '../../../services/stamping/op-stamping-service';
import { StampingOrderDetail } from '../../../models/stamping/stamping-order-detail';
import { PaginatedResponse } from '../../../common/interfaces/paginated-response';
import { TableColumn } from '../../../common/interfaces/table-column';
import { TableActions } from '../../../common/interfaces/table-actions';
import { TableActionEvent } from '../../../common/interfaces/table-action-event';
import { TableTemplate } from '../../../directives/table-template';
import { SHIFT_CYCLES_CONFIG } from '../../../common/const/shift-cycles-config';
import { calculateMeters, getQuantityUnit } from '../../../common/functions/processes-machine-type';
import { orderErrorMessage } from '../../../common/functions/order-visibility';
import { AppConfigService } from '../../../services/core/app-config-service';
import { UiErrorMessage } from '../../../shared/elements/ui-error-message/ui-error-message';
import { CharSquare } from '../../../shared/components/widgets/char-square/char-square';

const TABS: TabItem[] = [
  { key: 'tab1', label: 'Auditar OP' },
  { key: 'tab2', label: 'Auditorías' },
];

@Component({
  selector: 'app-stamping-auditory',
  imports: [UiErrorMessage, WorkSpaceLayout, UiTabs, UiIcon, OrderHeader, OrderSkuAuditTable, OrderSearcher, UiButton, AuditQuantityModal, DataTable, TableTemplate, UiBadge, DatePipe, DecimalPipe, SideModalLayout, Metadata, AuditStatusSummary, CharSquare],
  templateUrl: './auditory.html',
})
export class StampingAuditory extends BaseProductionOrderPage {
  protected override loadExtras = false;
  // Same source as shift-cycles: stamping-orders/detail already carries everything, so the generic
  // production-orders/detail is not requested on the deep-link path. Processes machines (CALANDRA)
  // are detected from the SAM machine type and loaded from production-orders/processes.
  // The context swallows loader errors (the order just stays null), so the reason a direct URL could not load
  // its order (not found, restricted ERP state or technical error) is kept here to show it next to the searcher.
  private appConfig = inject(AppConfigService);
  protected orderLoadError = signal<string | null>(null);

  protected override orderLoader = (docType: string, docNumber: number) =>
    this.opStampingService.getOrderByMachineType(docType, docNumber).pipe(
      catchError((err) => {
        this.orderLoadError.set(orderErrorMessage(err, docType, docNumber, this.appConfig.showAllProductionOrders));
        return throwError(() => err);
      }),
    );

  // OP search here is by number only, across doc types — same traceability
  // lookup used by the stamping module's shift-cycles searcher.
  protected searchByNumberOnly = SHIFT_CYCLES_CONFIG['stamping'].searchByNumberOnly;

  private auditQuantityModal = inject(AuditQuantityModalService);
  private dialogService = inject(DialogService);
  private auditRecordService = inject(AuditRecordService);
  private opStampingService = inject(OPStampingService);

  private context = this.contextService.context;
  contextDocTypes = computed(() => this.context()?.docTypes ?? []);

  activeTab = signal('tab1');
  tabs = TABS;

  // Set whenever tab1 changes something that the tab2 audited-ops list could
  // reflect (e.g. editing a color's audited_quantity after the OP was
  // already confirmed, which changes its Auditada/Resultado columns).
  // confirmAuditBlock/deleteAuditBlock refresh the list themselves already,
  // so this flag only needs setting from the color-edit path.
  // The audited-ops list is lazy: it is fetched the first time tab2 is opened and again only after a change.
  private auditedOpsDirty = true;

  // Unpaged full set for the loaded OP — feeds the "Auditar OP" tab's
  // Auditada/Estado columns, which must see every color regardless of any
  // pager.
  protected auditRecordsAll = signal<AuditRecord[]>([]);
  // Instant "is_audited" flag for the loaded OP, from the lightweight status
  // endpoint (GET /audit-records/status/?docType=&docNumber=) — resolves as
  // soon as the OP is found, without waiting on the full per-color fetch.
  // Full color set for the loaded OP at the moment a row's edit icon was
  // clicked — needed to merge the modal's single-color result back into a
  // complete replaceBulk payload (the other colors must survive the replace).
  private currentAuditRecords: AuditRecord[] = [];

  // CALANDRA only: meters typed in the edit modal (color -> meters). They stay local, and are saved only when the
  // auditor confirms the color with its check icon, so a draft is never treated as confirmed.
  protected meterDrafts = signal<Record<string, number>>({});

  private setMeterDraft(color: string, meters: number | null): void {
    this.meterDrafts.update(({ [color]: _, ...rest }) => (meters == null ? rest : { ...rest, [color]: meters }));
  }

  // "Piezas a estampar" header stat — sourced from the stamping-orders/detail
  // endpoint (same one stamping-record uses), not production-orders/detail,
  // since the multiplier (stamped_pieces) lives per reference+SAM. A
  // reference can have more than one candidate SAM (different machine/
  // technique); only resolved automatically when there's exactly one.
  protected stampingOrderDetail = signal<StampingOrderDetail | null>(null);

  protected referenceSams = computed(() => this.stampingOrderDetail()?.referenceSams ?? []);

  protected selectedReferenceSam = computed(() => {
    const sams = this.referenceSams();
    return sams.length === 1 ? sams[0] : null;
  });

  protected piecesToStamp = computed<number | null>(() => {
    const sam = this.selectedReferenceSam();
    const orderedQty = this.stampingOrderDetail()?.orderedQty;
    if (!sam || orderedQty == null) return null;
    return orderedQty * sam.stamped_pieces;
  });

  // Processes machines (CALANDRA) measure the order in kg: every quantity on this page is kg.
  // ERP cut / stamping TP status of the loaded OP; null while loading or when the status call fails ('unavailable').
  protected opErpStatus = signal<AuditStatus | null>(null);

  // True only once the audit records of the loaded OP have been resolved. Until then (and if loading fails)
  // no editing action is shown, so default empty records never look like an editable audit.
  protected auditReady = signal(false);

  protected quantityUnit = computed<string | null>(() => getQuantityUnit(this.productionOrder()));

  protected headerExtraCards = computed(() => {
    if (this.quantityUnit()) {
      const kg = this.productionOrder()?.orderedQty;
      return [{ title: 'Total a auditar', data: kg != null ? `${kg} ${this.quantityUnit()}` : 'No configurado' }];
    }
    return [{ title: 'Piezas a estampar', data: this.piecesToStamp() != null ? String(this.piecesToStamp()) : 'No configurado' }];
  });

  // "Auditoría" tab — global list of every OP already confirmed
  // (is_audited=True), independent of whichever OP is loaded in "Auditar OP".
  // Most recently audited first (backend orders by -updated_at).
  protected auditedOpsResponse = signal<PaginatedResponse<AuditedOpSummary> | null>(null);
  private auditedOpsPage = 1;
  private auditedOpsLimit = environment.DEFAULT_PAGE_SIZE;
  private auditedOpsSearchTerm = '';

  // Display mapping of an audited-OP row's own totals (same rule the row badge used before).
  protected rowApprovalStatus(op: Pick<AuditedOpSummary, 'matches_total' | 'total_audited_quantity' | 'total_ordered_quantity'>): OpApprovalStatus {
    if (op.matches_total) return 'approved';
    return op.total_audited_quantity > op.total_ordered_quantity ? 'surplus' : 'incomplete';
  }

  // Display mapping of the backend's cut_completed (true / false / null) — no completion logic here.
  protected cutStatus(op: AuditedOpSummary): { intent: BadgeIntent; label: string } {
    if (op.cut_completed == null) return { intent: 'inactive', label: 'Sin datos' };
    return op.cut_completed ? { intent: 'active', label: 'Completo' } : { intent: 'warning', label: 'Pendiente' };
  }

  // Plain difference of the backend's two cut quantities; null when either is missing or nothing is left.
  protected cutRemaining(op: AuditedOpSummary): number | null {
    const t = op.cut_tracking;
    if (t?.qty_to_execute == null || t.qty_completed == null) return null;
    const remaining = t.qty_to_execute - t.qty_completed;
    return remaining > 0 ? remaining : null;
  }

  protected auditedOpsColumns: TableColumn<AuditedOpSummary>[] = [
    { field: 'updated_at', label: 'Fecha', type: 'template', templateName: 'auditedAtTemplate' },
    { field: 'op_type', label: 'Tipo OP' },
    { field: 'op_number', label: 'N° OP' },
    { field: 'cut_completed', label: 'TP corte', type: 'template', templateName: 'cutStatusTemplate', align: 'center', filterValue: (row) => this.cutStatus(row).label },
    { field: 'matches_total', label: 'Resultado', type: 'template', templateName: 'matchesTotalTemplate', align: 'center' },
    { field: 'total_ordered_quantity', label: 'Cantidad Ord.', align: 'center' },
  ];

  protected auditedOpsActions: TableActions = {
    view: { enabled: true, title: 'Auditoría', iconName: 'eye', toolTip: 'Ver detalle' },
    edit: { enabled: false },
    delete: { enabled: true, title: 'Eliminar auditoría', iconName: 'trash', toolTip: 'Eliminar' },
    create: { enabled: false },
  };

  // Side-modal detail for a row in the "Auditoría" tab's audited-ops list —
  // the per-color breakdown fetched on demand (the list itself only carries
  // OP-level totals) plus the row's own audit metadata.
  protected selectedAuditedOp = signal<AuditedOpSummary | null>(null);
  protected selectedAuditedOpRecords = signal<AuditRecord[]>([]);
  protected selectedAuditedOpUnit = signal<string | null>(null);

  protected hasAuditRecords = computed(() => this.auditRecordsAll().length > 0);

  // Every color in the OP has an audit entry — even a 0 counts, it just
  // means the auditor reviewed that color. This gates the "Confirmar"
  // button: you must review every color before closing out the audit,
  // whether or not the counts actually match.
  protected allColorsAudited = computed(() => {
    const order = this.productionOrder();
    const records = this.auditRecordsAll();
    if (!order || records.length === 0) return false;
    return records.length === order.colorRows.length;
  });

  // Global OP indicator (visible next to the tabs, either tab). "approved"
  // requires EVERY color to individually match — not just the OP-level sum
  // (matches_total), which can hide one color under-audited offsetting
  // another over-audited. "surplus" flags when a color was audited above its
  // ordered quantity, distinct from a plain "incomplete" (still short).
  protected opApprovalStatus = computed<'unaudited' | 'incomplete' | 'surplus' | 'approved'>(() => {
    const records = this.auditRecordsAll();
    if (records.length === 0) return 'unaudited';
    if (!this.allColorsAudited()) return 'incomplete';

    if (records.some((r) => r.audited_quantity > r.ordered_quantity)) return 'surplus';
    const allColorsMatch = records.every((r) => r.quantities_match);
    return allColorsMatch ? 'approved' : 'incomplete';
  });

  // CALANDRA (kg unit) also needs the meters of every color before the audit can be approved;
  // other machine types keep the plain allColorsAudited() rule. The API enforces it as well.
  protected canApprove = computed(() => {
    if (!this.allColorsAudited()) return false;
    if (!this.quantityUnit()) return true;
    return this.auditRecordsAll().every((r) => r.audited_meters != null);
  });

  protected isConfirmed = computed(() => this.auditRecordsAll().some((r) => r.is_audited));

  // % of quantity audited — total ordered quantity across every color of the
  // OP (100% baseline) vs. audited_quantity actually entered so far. Not the
  // color-count ratio: a color with 0 entered still counts as 0 toward the
  // numerator here, and colors with no entry yet at all also contribute 0.
  protected auditedQuantityPercentage = computed(() => {
    const colors = this.productionOrder()?.colorRows ?? [];
    const totalOrdered = colors.reduce((sum, c) => sum + (Number(c.totals?.orderedQty) || 0), 0);
    if (totalOrdered === 0) return 0;

    const totalAudited = this.auditRecordsAll().reduce((sum, r) => sum + r.audited_quantity, 0);
    return Math.round((totalAudited / totalOrdered) * 100);
  });

  // "Auditar OP" tab table — row-level edit opens the same per-color audit
  // modal as the "Auditoría" tab, whether that color has been audited yet or not.
  // Once the audit is confirmed (isConfirmed), it's locked — no more edits,
  // so the whole Acciones column (edit + one-click check) disappears.
  protected get opTableActions(): TableActions {
    return {
      view: { enabled: false },
      edit: { enabled: this.auditReady() && !this.isConfirmed(), title: 'Editar color', iconName: 'pencil', toolTip: 'Editar' },
      delete: { enabled: false },
      create: { enabled: false },
    };
  }

  protected override beforeLoad(): void {
    this.activeTab.set('tab1');
    this.orderLoadError.set(null);
  }

  onTabChange(key: string): void {
    this.activeTab.set(key);
    if (key === 'tab2' && this.auditedOpsDirty) this.loadAuditedOps();
  }

  // After a change: reload now if tab2 is visible, otherwise on its next activation.
  private refreshAuditedOps(): void {
    this.auditedOpsDirty = true;
    if (this.activeTab() === 'tab2') this.loadAuditedOps();
  }

  goToSearch(): void {
    this.productionOrder.set(null);
    this.meterDrafts.set({});
    this.auditRecordsAll.set([]);
    this.stampingOrderDetail.set(null);
    this.opErpStatus.set(null);
    this.auditReady.set(false);
  }

  override setDocument(doc: ProductionOrder | null): void {
    this.auditReady.set(false);
    this.meterDrafts.set({});
    super.setDocument(doc);
    if (!doc) return;
    this.loadOrderExtras(doc);
  }

  // Loads everything the "Auditar OP" tab needs for a newly-found OP —
  // audit status, per-color records, and the stamping order detail (for
  // "Piezas a estampar") — as one combined request so the loader stays
  // visible until all three resolve, instead of hiding as soon as the
  // fastest one finishes.
  private loadOrderExtras(order: ProductionOrder): void {
    this.loaderService.showLoader();
    // Called inside loadContext's `next`, before its finalize releases the counter: the layout skeleton
    // stays until records and status resolve, so the table never appears in its default state.
    this.wslService.start();
    forkJoin({
      records: this.auditRecordService.all({ op_number: order.documentNumber, op_rowid: order.rowId, op_type: order.documentType }),
      // The searcher already fetched stamping-orders/detail: reuse it instead of requesting it again.
      detail: 'referenceSams' in order
        ? of(order as StampingOrderDetail)
        : this.opStampingService
            .getOrderDetail(order.documentType, order.documentNumber)
            .pipe(catchError(() => of(null))),
      erpStatus: this.auditRecordService
        .getStatus(order.documentType, order.documentNumber)
        .pipe(catchError(() => of(null))),
    })
      .pipe(finalize(() => { this.loaderService.hideLoader(); this.wslService.end(); }))
      .subscribe(({ records, detail, erpStatus }) => {
        this.auditRecordsAll.set(records);
        this.opErpStatus.set(erpStatus);
        this.stampingOrderDetail.set(detail);
        this.auditReady.set(true);
      });
  }

  private loadAuditedOps(): void {
    this.auditedOpsDirty = false;
    const offset = (this.auditedOpsPage - 1) * this.auditedOpsLimit;
    this.wslService.start();
    this.auditRecordService
      .getAuditedOps(this.auditedOpsLimit, offset, this.auditedOpsSearchTerm)
      .pipe(finalize(() => this.wslService.end()))
      .subscribe({
        next: (res) => this.auditedOpsResponse.set(res),
        // Keep it dirty so returning to the tab retries.
        error: () => (this.auditedOpsDirty = true),
      });
  }

  auditedOpsPagerHandler(value: { page: number; pageSize: number }): void {
    this.auditedOpsPage = value.page;
    this.auditedOpsLimit = value.pageSize;
    this.loadAuditedOps();
  }

  // Search by op_number, same pattern as PaginatedCrudPage.searchHandler.
  auditedOpsSearchHandler(value: string): void {
    this.auditedOpsSearchTerm = value;
    this.auditedOpsPage = 1;
    this.loadAuditedOps();
  }

  onAuditedOpAction(event: TableActionEvent<AuditedOpSummary>): void {
    if (event.type === 'delete') this.deleteAuditedOp(event.obj);
    if (event.type === 'view') this.viewAuditedOp(event.obj);
  }

  private viewAuditedOp(row: AuditedOpSummary): void {
    if (row.op_number == null || row.op_rowid == null || row.op_type == null) return;

    this.loaderService.showLoader();
    forkJoin({
      records: this.auditRecordService.all({ op_number: row.op_number, op_rowid: row.op_rowid, op_type: row.op_type }),
      // The audited-ops list carries no machine type: read it from the order's SAMs to pick the unit.
      detail: this.opStampingService.getOrderDetail(row.op_type, row.op_number).pipe(catchError(() => of(null))),
    })
      .pipe(finalize(() => this.loaderService.hideLoader()))
      .subscribe(({ records, detail }) => {
        this.selectedAuditedOp.set(row);
        this.selectedAuditedOpRecords.set(records);
        this.selectedAuditedOpUnit.set(getQuantityUnit(detail));
        this.dialogService.openSideModal('Auditoría', 'Cerrar');
      });
  }

  protected closeAuditedOpDetail(): void {
    this.dialogService.closeModal();
  }

  private deleteAuditedOp(row: AuditedOpSummary): void {
    if (row.op_number == null || row.op_rowid == null || row.op_type == null) return;

    this.dialogService.openConfirm(
      'Eliminar auditoría',
      `¿Eliminar la auditoría de la OP ${row.op_number}?`,
      'Eliminar',
      () => {
        this.dialogService.closeConfirm();
        if (this.checkInFlight) return;
        this.checkInFlight = true;
        this.loaderService.showLoader();
        this.auditRecordService
          .deleteBulk(row.op_number!, row.op_rowid!, row.op_type!)
          .pipe(finalize(() => { this.checkInFlight = false; this.loaderService.hideLoader(); }))
          .subscribe({
            next: () => {
              this.refreshAuditedOps();

              // The deleted block might be the one currently loaded in "Auditar OP".
              const current = this.productionOrder();
              if (current && current.documentNumber === row.op_number && current.documentType === row.op_type) {
                this.auditRecordsAll.set([]);
                this.meterDrafts.set({});
              }

              this.dialogService.openToast('Auditoría eliminada', `Se eliminó la auditoría de la OP ${row.op_number}.`, 'check');
            },
            error: (err) => {
              this.dialogService.openToast('No se pudo eliminar', this.firstApiError(err) ?? 'Error al eliminar la auditoría.', 'fail');
            },
          });
      },
    );
  }

  onOpTableAction(event: TableActionEvent<OpColorRow>): void {
    if (event.type !== 'edit') return;
    this.openColorEditModal(event.obj.color);
  }

  private openColorEditModal(color: string): void {
    const order = this.productionOrder();
    if (!order) return;
    const colorRow = order.colorRows.find((c) => c.color === color);

    this.loaderService.showLoader();
    this.auditRecordService
      .all({ op_number: order.documentNumber, op_rowid: order.rowId, op_type: order.documentType })
      .pipe(finalize(() => this.loaderService.hideLoader()))
      .subscribe((records) => {
        this.currentAuditRecords = records;
        const existing = records.find((r) => r.color === color);
        // CALANDRA: prefill with what the table shows (draft, saved or calculated), so the auditor edits that value.
        const meters = this.meterDrafts()[color] ?? this.toMeters(existing?.audited_meters)
          ?? (this.quantityUnit() ? calculateMeters(Number(colorRow?.totals?.orderedQty) || 0, order.fabricShrinkage) : null);
        this.auditQuantityModal.open(order, color, existing?.audited_quantity ?? null, meters);
      });
  }

  // Blocks a second one-click audit until the save (onAuditQuantitySaved) settles.
  protected checkInFlight = false;

  // One-click "check" action from the table — audits the color with its
  // ordered (estipulada) quantity directly, skipping the modal, then saves
  // through the same path as a manual edit. Standard orders only: the table
  // hides that button for processes machines (CALANDRA); there the check next to the meters confirms the shown
  // meters (draft, else the calculated suggestion) and saves them through the same path.
  protected onCheckOrderColor(row: OpColorRow): void {
    const order = this.productionOrder();
    if (!order || this.checkInFlight) return;

    const match = order.colorRows.find((c) => c.color === row.color);
    if (!match) return;

    let meters: number | undefined;
    if (this.quantityUnit()) {
      const kg = Number(match.totals?.orderedQty) || 0;
      const value = this.meterDrafts()[row.color] ?? calculateMeters(kg, order.fabricShrinkage);
      const range = calculateMeterRange(kg, order.fabricShrinkage);
      if (value == null || (range && (value < range.min || value > range.max))) {
        this.dialogService.openToast('No se pudo auditar', 'Cantidad de metros no válida. Verifique el peso registrado y el factor de rendimiento de la tela.', 'fail');
        return;
      }
      meters = value;
    }

    this.checkInFlight = true;
    this.loaderService.showLoader();
    // One pipeline for the whole approval: the loader hides only after the save response has
    // refreshed the table, so it never disappears while stale audit data is on screen.
    this.auditRecordService
      .all({ op_number: order.documentNumber, op_rowid: order.rowId, op_type: order.documentType })
      .pipe(
        switchMap((records) => {
          this.currentAuditRecords = records;
          const quantity = Number(match.totals?.orderedQty) || 0;
          return this.saveAuditRow(order, {
            color: match.color,
            quantity,
            orderedQty: quantity,
            skuRowIds: match.skus.map((s) => s.skuRowId),
            ...(meters !== undefined ? { meters } : {}),
          });
        }),
        finalize(() => { this.checkInFlight = false; this.loaderService.hideLoader(); }),
      )
      .subscribe({
        error: (err) => {
          this.dialogService.openToast('No se pudo auditar', this.firstApiError(err) ?? 'Error al guardar la auditoría.', 'fail');
        },
      });
  }

  deleteAuditBlock(): void {
    const order = this.productionOrder();
    if (!order) return;

    this.dialogService.openConfirm(
      'Eliminar auditoría',
      `¿Eliminar la auditoría de la OP ${order.documentNumber}?`,
      'Eliminar',
      () => {
        this.dialogService.closeConfirm();
        if (this.checkInFlight) return;
        this.checkInFlight = true;
        this.loaderService.showLoader();
        this.auditRecordService
          .deleteBulk(order.documentNumber, order.rowId, order.documentType)
          .pipe(finalize(() => { this.checkInFlight = false; this.loaderService.hideLoader(); }))
          .subscribe({
            next: () => {
              this.auditRecordsAll.set([]);
              this.meterDrafts.set({});
              this.refreshAuditedOps();
              this.dialogService.openToast('Auditoría eliminada', `Se eliminó la auditoría de la OP ${order.documentNumber}.`, 'check');
            },
            error: (err) => {
              this.dialogService.openToast('No se pudo eliminar', this.firstApiError(err) ?? 'Error al eliminar la auditoría.', 'fail');
            },
          });
      },
    );
  }

  confirmAuditBlock(): void {
    const order = this.productionOrder();
    if (!order) return;

    if (this.checkInFlight) return;
    this.checkInFlight = true;
    this.loaderService.showLoader();
    this.auditRecordService
      .confirmBulk(order.documentNumber, order.rowId, order.documentType)
      .pipe(finalize(() => { this.checkInFlight = false; this.loaderService.hideLoader(); }))
      .subscribe({
        next: (records) => {
          this.auditRecordsAll.set(records);
          this.activeTab.set('tab2');
          this.refreshAuditedOps();
          this.dialogService.openToast('Auditoría confirmada', `Se confirmó la auditoría de la OP ${order.documentNumber}.`, 'check');
        },
        error: (err) => {
          const message = err?.error?.audited_meters ?? 'Error al confirmar la auditoría.';
          this.dialogService.openToast('No se pudo confirmar', message, 'fail');
        },
      });
  }

  onAuditQuantitySaved(row: AuditedColorQuantity): void {
    const order = this.productionOrder();
    if (!order || this.checkInFlight) return;
    this.checkInFlight = true;

    // CALANDRA: keep the typed meters as a draft while saving, so they survive a failed save (never shown as
    // confirmed); saveAuditRow clears the draft once the backend confirms.
    if (this.quantityUnit()) this.setMeterDraft(row.color, row.meters ?? null);

    this.loaderService.showLoader();
    this.saveAuditRow(order, row)
      .pipe(finalize(() => { this.checkInFlight = false; this.loaderService.hideLoader(); }))
      .subscribe({
        // The modal stays open on error so the typed quantity is not lost.
        next: () => this.auditQuantityModal.close(),
        error: (err) => {
          this.dialogService.openToast('No se pudo guardar', this.firstApiError(err) ?? 'Error al guardar la auditoría.', 'fail');
        },
      });
  }

  // Saves one color through replaceBulk and refreshes the table from its response, which is the full
  // replaced block in the same shape as audit-records/all, so no extra GET is needed. The state is
  // only updated after the backend confirms the save; on error nothing changes.
  private saveAuditRow(order: ProductionOrder, row: AuditedColorQuantity): Observable<AuditRecord[]> {
    // The modal only carries the edited color — merge it back into the full
    // set fetched when it was opened so replaceBulk (which replaces the
    // whole block, not a single row) doesn't drop the other colors. When the
    // block doesn't exist yet, currentAuditRecords is empty and this just
    // creates it with the one color.
    const finalRows = this.mergeWithCurrentRecords(row);

    // CALANDRA kg come from the ERP as decimals (e.g. 248.2) but the audit columns are integers,
    // so they are stored as whole kg; ordered and audited are rounded alike so they still match.
    const whole = (n: number) => (this.quantityUnit() ? Math.round(n) : n);

    const payload: AuditRecordBulkPayload = {
      op_number: order.documentNumber,
      op_rowid: order.rowId,
      op_type: order.documentType,
      total_ordered_quantity: finalRows.reduce((sum, r) => sum + whole(r.orderedQty), 0),
      colors: finalRows.map((r) => ({
        color: r.color,
        sku_rowids: r.skuRowIds,
        ordered_quantity: whole(r.orderedQty),
        audited_quantity: whole(r.quantity),
        // Only CALANDRA sends meters; for the rest the key is omitted and the payload is unchanged.
        ...(r.meters !== undefined ? { audited_meters: r.meters } : {}),
      })),
    };

    return this.auditRecordService.replaceBulk(payload).pipe(
      tap((records) => {
        this.auditRecordsAll.set(records);
        this.setMeterDraft(row.color, null);
        this.auditedOpsDirty = true;
        this.dialogService.openToast('Auditoría guardada', `Se registró la cantidad auditada de ${row.color}.`, 'check');
      }),
    );
  }

  // First message of a DRF validation error ({colors: [{field: ['msg']}]}, {detail: 'msg'}); null if none.
  private firstApiError(err: unknown): string | null {
    const find = (v: unknown): string | null => {
      if (typeof v === 'string') return v;
      if (Array.isArray(v)) return v.map(find).find((m) => m) ?? null;
      if (v && typeof v === 'object') return Object.values(v).map(find).find((m) => m) ?? null;
      return null;
    };
    return find((err as { error?: unknown })?.error);
  }

  private mergeWithCurrentRecords(edited: AuditedColorQuantity): AuditedColorQuantity[] {
    const others = this.currentAuditRecords
      .filter((r) => r.color !== edited.color)
      .map((r) => ({
        color: r.color,
        quantity: r.audited_quantity,
        orderedQty: r.ordered_quantity,
        skuRowIds: r.sku_rowids,
        // Keep the meters already saved for the colors that are not being edited.
        ...(this.quantityUnit() ? { meters: this.toMeters(r.audited_meters) } : {}),
      }));
    return [...others, edited];
  }

  // The API returns DECIMAL as a string ("12.50"); null when no meters were saved.
  private toMeters(value: number | string | null | undefined): number | null {
    return value == null ? null : Number(value);
  }
}
