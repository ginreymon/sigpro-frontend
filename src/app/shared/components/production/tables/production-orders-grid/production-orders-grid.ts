import { Component, computed, DestroyRef, inject, Input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import { AppConfigService } from '../../../../../services/core/app-config-service';
import { AppSettingKey } from '../../../../../services/core/app-setting-keys';
import { LoaderService } from '../../../../../services/common/loader-service';
import { NgTemplateOutlet } from '@angular/common';
import { TABLE_FRAME } from '../../../table/table-head-style';
import { UiSkuCell } from '../../../../elements/ui-sku-cell/ui-sku-cell';
import { CELL_STATE_LABELS } from '../../../../elements/ui-sku-cell/sku-cell-style';
import { skuProductionState } from '../../../../../common/functions/sku-state';
import { PrioritySkuSelection } from '../../../../../models/satellite/satellite-priorities';
import { SkuDetail } from '../../../../../models/production/sku-detail';
import { UiTooltipFixed } from '../../../../elements/ui-tooltip-fixed/ui-tooltip-fixed';
import { UiIcon } from '../../../../elements/ui-icon/ui-icon';
import { TableColumnFilter } from '../../../table/table-column-filter/table-column-filter';
import { ProductionOrdersTable } from '../production-orders-table/production-orders-table';
import { GridColorsView } from './grid-colors-view';
import { GridSizesView } from './grid-sizes-view';
import { selectedUnits, summarizeSelection, reorderSelection } from './grid-selection';
import { GridReorderModal, ReorderItem } from './grid-reorder-modal';
import { colorSelectionOrder, columnSelectionOrder, customKey, isCellSelected, sizeKey } from './grid-view';

// What the grid reports when sending: SKU ids ranked by selection order (the host adds the OP).
export type SkuPrioritySelection = Omit<PrioritySkuSelection, 'op_rowid'>;

// Shell of the production orders grid. Data, filter, totals, selection and the colors/sizes switch
// are inherited from ProductionOrdersTable; the two views only render them (GridColorsView / GridSizesView).
@Component({
  selector: 'app-production-orders-grid',
  imports: [UiSkuCell, UiTooltipFixed, UiIcon, TableColumnFilter, NgTemplateOutlet, GridColorsView, GridSizesView, GridReorderModal],
  templateUrl: './production-orders-grid.html',
})
export class ProductionOrdersGrid extends ProductionOrdersTable {
  // false hides the tooltips of the size and color headers.
  @Input() headerTooltips = true;
  // Selection about to be sent, worded for the footer: colors (row mode), sizes (column mode) or lone cells.
  get selectedPriorities(): { count: number; text: string } {
    const mode = this.selectionMode();
    const count = mode === 'row' ? colorSelectionOrder(this.selection(), this.columnKeys).size
      : mode === 'column' ? columnSelectionOrder(this.selection(), this.filteredSkuColors).size
      : this.selectedCount;
    const [one, many, oneSel] = mode === 'row' ? ['color', 'colores', 'seleccionado']
      : mode === 'column' ? ['talla', 'tallas', 'seleccionada'] : ['celda', 'celdas', 'seleccionada'];
    return { count, text: `${count} ${count === 1 ? one : many} ${count === 1 ? oneSel : oneSel + 's'}` };
  }

  // Cell tooltip: with 2+ lines selected, clicking a selected cell opens the reorder modal.
  get cellTitle(): string {
    const mode = this.selectionMode();
    return (mode === 'row' || mode === 'column') && this.selectedPriorities.count >= 2
      ? 'Clic para cambiar o reordenar prioridades' : 'Seleccionar celda';
  }

  // Optional host action run when the user confirms "Send priorities" (receives the selected SKUs, ranked);
  // without it the temporary simulation toast is shown.
  @Input() onSendConfirmed: ((skus: SkuPrioritySelection) => void) | null = null;
  // Host send state, mirrored on the grid's own send button so every send button looks the same.
  @Input() sendBusy = false;
  @Input() sendBlocked = false; // host says nothing can be sent right now
  @Input() sendStatus: 'ok' | 'error' | null = null;
  // The grid allows a single selection mode at a time (rows, columns, or a cell growing into its row/column).
  constructor() {
    super();
    this.strictSelection = true;
  }
  protected readonly frame = TABLE_FRAME;
  // Size filter of the sizes view; kept here so it survives the colors/sizes switch.
  protected readonly selectedSizes = signal<ReadonlySet<string>>(new Set());
  // Derived from the centralized selection set; survives the colors/sizes switch and is scoped to this grid's order.
  protected readonly selectionSummary = computed(() => {
    const { po, colors } = this.orderMatrix();
    return summarizeSelection(selectedUnits(po, colors, this.selection()));
  });
  protected readonly skuState = skuProductionState;
  // Selection summary panel; collapsing it gives the table more room.
  protected readonly summaryOpen = signal(true);

  private readonly appConfig = inject(AppConfigService);
  private readonly loader = inject(LoaderService);
  private readonly destroyRef = inject(DestroyRef);
  readonly checkingSetting = signal(false); // blocks repeated clicks while the setting loads

  // Enabled only when the selection resolves to at least one real cell (same rules as the selection summary).
  readonly canSendPriorities = computed(() => this.selectionSummary().cells > 0 && !this.checkingSetting());

  // TEMPORARY SIMULATION: confirming only shows the success toast. The priority submission, the in-app
  // notification and the email are NOT implemented yet, so no API is called and no data is modified.
  sendPriorities(): void {
    if (!this.canSendPriorities()) return;
    const po = this.productionOrder;
    if (!po) return;
    const op = `${po.documentType} ${po.documentNumber}`;
    this.checkingSetting.set(true);
    this.loader.showLoader();
    // Settings are loaded once and kept in memory: once cached this resolves at once, with no request. A failed
    // load leaves the cache empty, so the email flag reads false (in-app only).
    this.appConfig.load().pipe(finalize(() => this.loader.hideLoader()), takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => this.confirmPriorities(op, this.appConfig.getBoolean(AppSettingKey.SEND_PRIORITY_NOTIFICATION_EMAIL)),
    });
  }

  private confirmPriorities(op: string, withEmail: boolean): void {
    this.checkingSetting.set(false);
    const message = withEmail
      ? `Se enviarán las prioridades de la ${op}. Se generará una notificación en la aplicación y un correo electrónico.`
      : `Se enviarán las prioridades de la ${op}. Se generará solo una notificación en la aplicación, sin correo electrónico.`;
    this.dialogService.openConfirm('Enviar prioridades', message, 'Confirmar', () => {
      this.dialogService.closeConfirm(); // close at once; the host shows the loader while it sends
      if (this.onSendConfirmed) this.onSendConfirmed(this.skuPrioritySelection());
      else this.dialogService.openToast('Prioridades enviadas', 'Simulación temporal: aún no se envió ninguna prioridad ni notificación.', undefined, 3000);
    });
  }

  // Selected SKUs, each with the order number of its column (sizes view: the size column; colors view: the color
  // row), so SKUs of the same line share it. Cells selected one by one are numbered in selection order.
  private skuPrioritySelection(): SkuPrioritySelection {
    const { po, colors } = this.orderMatrix();
    const mode = this.selectionMode();
    const lineOrder = mode === 'row' ? colorSelectionOrder(this.selection(), this.columnKeys)
      : mode === 'column' ? columnSelectionOrder(this.selection(), this.filteredSkuColors) : null;
    const items = selectedUnits(po, colors, this.selection())
      .filter((u) => u.skuRowId > 0)
      .map((u, i) => ({
        sku_rowid: u.skuRowId,
        position: (mode === 'row' ? lineOrder?.get(u.color) : mode === 'column' ? lineOrder?.get(sizeKey(u.size)) : undefined) ?? i + 1,
      }));
    return { selection_mode: mode === 'row' ? 'COLOR' : mode === 'column' ? 'SIZE' : 'SKU', items };
  }

  protected skuLabel(sku: SkuDetail): string {
    return `${CELL_STATE_LABELS[skuProductionState(sku)]} · producido ${this.getProducedQty(sku)} / ordenado ${sku.orderedQty}`;
  }

  // Lines being reordered (colors in row mode, columns in column mode); null = modal closed.
  protected readonly reorderItems = signal<ReorderItem[] | null>(null);

  // Clicking a cell of an already selected set of 2+ lines opens the reorder modal instead of toggling.
  protected override toggleCell(event: Event, color: string, columnKey: string): void {
    const mode = this.selectionMode();
    if (mode !== 'row' && mode !== 'column') return super.toggleCell(event, color, columnKey);
    if ((event.target as HTMLElement).closest('button')) return;
    event.preventDefault();
    if (!isCellSelected(this.selection(), color, columnKey)) return;
    const keys = [...(mode === 'row'
      ? colorSelectionOrder(this.selection(), this.columnKeys)
      : columnSelectionOrder(this.selection(), this.filteredSkuColors)).keys()];
    if (keys.length < 2) return;
    this.reorderItems.set(keys.map((key) => ({ key, label: mode === 'row' ? key : this.columnLabel(key) })));
  }

  private columnLabel(key: string): string {
    const custom = this.customColumns.find((c) => customKey(c) === key);
    return custom ? custom.title : `${this.sizeTooltipLabel} ${key.slice(2)}`;
  }

  protected applyReorder(lines: string[]): void {
    this.selection.set(reorderSelection(this.selection(), this.selectionMode() === 'row' ? 'color' : 'column', lines));
    this.reorderItems.set(null);
  }
}
