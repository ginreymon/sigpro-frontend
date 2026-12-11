import { Component, ContentChildren, EventEmitter, inject, Input, Output, QueryList, signal, TemplateRef, ViewChild } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { ProductionOrder } from '../../../../../models/production/production-order';
import { ColorRowDetail } from '../../../../../models/production/color-row-detail';
import { SkuDetail } from '../../../../../models/production/sku-detail';
import { Totals } from '../../../../../models/production/totals';
import { UiTableButton } from '../../../../elements/ui-table-button/ui-table-button';
import { UiTooltipFixed } from '../../../../elements/ui-tooltip-fixed/ui-tooltip-fixed';
import { WorkSession } from '../../../../../models/production/work-session';
import { ButtonBaseType } from '../../../../../common/classes/button-base';
import { DialogService } from '../../../../../services/common/dialog-service';
import { SkuTaskDetail } from '../../../../../models/production/sku-task-detail';
import { ProductionOrderService } from '../../../../../services/production/production-order-service';
import { LoaderService } from '../../../../../services/common/loader-service';
import { finalize } from 'rxjs';
import { UiTooltip } from "../../../../elements/ui-tooltip/ui-tooltip";
import { UiIcon } from "../../../../elements/ui-icon/ui-icon";
import { TableColumnFilter } from '../../../table/table-column-filter/table-column-filter';
import { applyPendingRecords, buildColorSizeMatrix, emptySize, sumInto } from './color-size-matrix';
import { TableTemplate, TableTemplateContext } from '../../../../../directives/table-template';
import { ProductionTableCustomColumn } from './production-table-custom-column';
import { ProductionRecord } from '../../../../../models/production/production-record';

export type SelectionMode = 'none' | 'cell' | 'row' | 'column';

@Component({
  selector: 'app-production-orders-table',
  imports: [UiTableButton, UiTooltipFixed, UiTooltip, UiIcon, TableColumnFilter, NgTemplateOutlet],
  templateUrl: './production-orders-table.html',
  styleUrl: './production-orders-table.css',
})
export class ProductionOrdersTable {
  @ViewChild(TableColumnFilter) private colorFilterPanel!: TableColumnFilter;

  @Input() customColumns: ProductionTableCustomColumn[] = [];
  @Input() colorColumnLabel = 'Color SKU';
  @Input() sizeTooltipLabel = 'Talla';
  // Hides the generic Total column (its footer sums the size cells, which may be in a different unit than the per-color totals).
  @Input() hideTotalColumn = false;
  // Hides the per-size columns when customColumns replace them (CALANDRA: one synthetic row per color).
  @Input() hideSizeColumns = false;

  @ContentChildren(TableTemplate) private templates!: QueryList<TableTemplate<Totals>>;
  protected templateMap = new Map<string, TemplateRef<TableTemplateContext<Totals>>>();

  ngAfterContentInit(): void {
    this.templates.forEach((t) => this.templateMap.set(t.name, t.template));
  }

  // Opt-in: shows the standard/transposed switch and enables cell/row/column selection.
  @Input() allowTranspose = false;
  protected readonly transposed = signal(false);
  // Selected cells as `${color}|${columnKey}`; independent of orientation, so it survives the switch.
  protected readonly selection = signal<ReadonlySet<string>>(new Set());

  protected sizeKey = (size: string) => `s:${size}`;
  protected customKey = (col: ProductionTableCustomColumn) => `c:${col.templateName}`;
  private cellKey = (color: string, columnKey: string) => `${color}|${columnKey}`;

  protected get columnKeys(): string[] {
    return [
      ...(this.hideSizeColumns ? [] : this.sizes.map(this.sizeKey)),
      ...this.customColumns.map(this.customKey),
    ];
  }

  protected get selectedCount(): number {
    const sel = this.selection();
    let n = 0;
    for (const c of this.filteredSkuColors) for (const k of this.columnKeys) if (sel.has(this.cellKey(c.color, k))) n++;
    return n;
  }

  // Opt-in: only one selection mode at a time (rows, columns, or a single cell that may grow into
  // its own row or column). Off by default so other tables keep free-form selection.
  @Input() strictSelection = false;
  protected readonly selectionMode = signal<SelectionMode>('none');

  // Whether `kind` may act on `keys` given the current mode (always true when not strict).
  private isSelectionAllowed(keys: string[], kind: Exclude<SelectionMode, 'none'>): boolean {
    if (!this.strictSelection) return true;
    const mode = this.selectionMode();
    if (mode === 'none') return true;
    if (mode !== 'cell') return kind === mode;
    // Cell-first: only that cell (to deselect) or the row/column containing it.
    const [cell] = this.selection();
    return keys.includes(cell);
  }

  private toggleKeys(keys: string[], kind: Exclude<SelectionMode, 'none'>): void {
    if (!this.isSelectionAllowed(keys, kind)) return;
    const next = new Set(this.selection());
    const allOn = keys.every((k) => next.has(k));
    keys.forEach((k) => (allOn ? next.delete(k) : next.add(k)));
    this.selection.set(next);
    // Cell mode only upgrades to row/column; an emptied selection resets the mode.
    if (next.size === 0) this.selectionMode.set('none');
    else if (this.selectionMode() !== 'cell' || kind !== 'cell') this.selectionMode.set(kind);
  }

  protected toggleCell(event: Event, color: string, columnKey: string): void {
    if (!this.allowTranspose) return;
    // Let action buttons (selectSKU) handle their own click.
    if ((event.target as HTMLElement).closest('button')) return;
    event.preventDefault();
    this.toggleKeys([this.cellKey(color, columnKey)], 'cell');
  }

  protected toggleRow(color: string): void {
    if (this.allowTranspose) this.toggleKeys(this.columnKeys.map((k) => this.cellKey(color, k)), 'row');
  }

  protected toggleColumn(columnKey: string): void {
    if (this.allowTranspose) this.toggleKeys(this.filteredSkuColors.map((c) => this.cellKey(c.color, columnKey)), 'column');
  }

  protected clearSelection(): void {
    this.selection.set(new Set());
    this.selectionMode.set('none');
  }

  protected isCellSelected(color: string, columnKey: string): boolean {
    return this.selection().has(this.cellKey(color, columnKey));
  }

  protected isRowSelected(color: string): boolean {
    return this.columnKeys.length > 0 && this.columnKeys.every((k) => this.isCellSelected(color, k));
  }

  protected isColumnSelected(columnKey: string): boolean {
    const colors = this.filteredSkuColors;
    return colors.length > 0 && colors.every((c) => this.isCellSelected(c.color, columnKey));
  }

  protected cellCls(color: string, columnKey: string): string {
    if (!this.allowTranspose) return '';
    return 'cursor-pointer outline-none transition-colors focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-300 '
      + (this.isCellSelected(color, columnKey)
        ? 'bg-brand-50 dark:bg-brand-900/40 shadow-[inset_0_0_0_1px_var(--color-brand-300)]'
        : 'hover:bg-brand-50/60 dark:hover:bg-brand-900/20');
  }

  protected headerCls(selected: boolean): string {
    if (!this.allowTranspose) return '';
    return 'cursor-pointer outline-none transition-colors focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-300 '
      + (selected ? '!bg-brand-100 !text-brand-700 dark:!bg-brand-800 dark:!text-brand-100' : 'hover:!bg-brand-50 dark:hover:!bg-brand-900/30');
  }

  protected segCls(active: boolean): string {
    return 'inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium outline-none transition-colors cursor-pointer focus-visible:ring-2 focus-visible:ring-brand-300 '
      + (active
        ? 'bg-white text-brand-700 shadow-sm dark:bg-slate-700 dark:text-brand-100'
        : 'text-gray-600 hover:text-gray-900 dark:text-slate-300 dark:hover:text-white');
  }

  private selectedColors = new Set<string>();
  protected colorFilterOpen = false;

  // Memoized so signal inputs of child views receive a stable reference; reset in updateFilteredTotals.
  private filteredColorsCache: ColorRowDetail[] | null = null;

  protected get filteredSkuColors(): ColorRowDetail[] {
    if (this.selectedColors.size === 0) return this.skuColors;
    return (this.filteredColorsCache ??= this.skuColors.filter((c) => this.selectedColors.has(c.color)));
  }

  protected filteredTotalBySizes: SkuDetail[] = [];
  protected filteredGrandTotal: SkuDetail = emptySize('');
  // Sum of the per-color totals of the visible colors (same unit as the row totals).
  protected filteredColorsTotal: SkuDetail = emptySize('');

  private updateFilteredTotals(): void {
    this.filteredColorsCache = null;
    const colorsTotal = emptySize('');
    this.filteredSkuColors.forEach((c) => sumInto(colorsTotal, c.totals as Totals));
    this.filteredColorsTotal = colorsTotal;

    if (this.selectedColors.size === 0) {
      this.filteredTotalBySizes = this.totalBySizes;
      this.filteredGrandTotal = this.grandTotal ?? emptySize('');
      return;
    }

    const unselectedSizes = this.skuColors
      .filter((c) => !this.selectedColors.has(c.color))
      .map((c) => c.skus);

    this.filteredTotalBySizes = this.totalBySizes.map((total, i) => {
      const result = { ...total };
      unselectedSizes.forEach((sizes) => {
        result.orderedQty -= sizes[i].orderedQty;
        result.completedQty -= sizes[i].completedQty;
        result.plannedQty -= sizes[i].plannedQty;
        result.wasteQty -= sizes[i].wasteQty;
        result.rejectedQty -= sizes[i].rejectedQty;
      });
      return result;
    });

    const grandTotal = emptySize('');
    this.filteredTotalBySizes.forEach((ts) => sumInto(grandTotal, ts));
    this.filteredGrandTotal = grandTotal;
  }


  protected get colorFilterValues(): string[] {
    return [...new Set(this.skuColors.map((c) => c.color))].sort((a, b) => a.localeCompare(b));
  }

  protected get isColorFilterActive(): boolean {
    return this.selectedColors.size > 0;
  }

  protected readonly isColorChecked = (value: any): boolean => this.selectedColors.has(value);

  protected toggleColorFilterDropdown(event: MouseEvent): void {
    event.stopPropagation();
    if (this.colorFilterOpen) {
      this.colorFilterPanel.close();
      return;
    }
    this.colorFilterOpen = true;
    this.colorFilterPanel.open(event.currentTarget as HTMLElement);
  }

  protected toggleColorValue(value: any): void {
    if (this.selectedColors.has(value)) this.selectedColors.delete(value);
    else this.selectedColors.add(value);
    this.updateFilteredTotals();
  }

  protected clearColorFilter(): void {
    this.selectedColors.clear();
    this.colorFilterPanel.close();
    this.updateFilteredTotals();
  }

  protected onColorFilterClosed(): void {
    this.colorFilterOpen = false;
  }
  private _productionOrder: ProductionOrder | null = null;
  private _pendingRecords: Partial<ProductionRecord>[] = [];
  sizes: string[] = [];
  skuColors: ColorRowDetail[] = [];
  totalBySizes: SkuDetail[] = [];
  grandTotal: SkuDetail | null = null;
  dialogService = inject(DialogService);
  poService = inject(ProductionOrderService);

  private loaderService = inject(LoaderService);

  get productionOrder() {
    return this._productionOrder;
  }

  @Input()
  set productionOrder(po: ProductionOrder | null) {
    this._productionOrder = po;
    this.clearSelection();
    this.recomputeMatrix();
  }

  // Registros manuales aún no persistidos (shift-cycles-manual: ver
  // ManualProductionRecordsStore) — se suman encima de productionOrder en
  // el navegador, sin volver a pedirla al backend. Ver applyPendingRecords.
  get pendingRecords() {
    return this._pendingRecords;
  }

  @Input()
  set pendingRecords(records: Partial<ProductionRecord>[]) {
    this._pendingRecords = records;
    this.recomputeMatrix();
  }

  // Signal mirror of the order and its color matrix, so derived selection data can be computed().
  protected readonly orderMatrix = signal<{ po: ProductionOrder | null; colors: ColorRowDetail[] }>({ po: null, colors: [] });

  private recomputeMatrix(): void {
    const po = this._productionOrder;

    if (!po) {
      this.sizes = [];
      this.skuColors = [];
      this.totalBySizes = [];
      this.grandTotal = null;
      this.orderMatrix.set({ po: null, colors: [] });
      this.updateFilteredTotals();
      return;
    }

    const matrix = buildColorSizeMatrix(applyPendingRecords(po, this._pendingRecords));
    this.sizes = matrix.sizes;
    this.skuColors = matrix.skuColors;
    this.totalBySizes = matrix.totalBySizes;
    this.grandTotal = matrix.grandTotal;
    this.orderMatrix.set({ po, colors: matrix.skuColors });
    this.updateFilteredTotals();
  }

  @Input() currentSession: WorkSession | null = null;
  @Input() readOnly: boolean = false;
  @Output() onSelectSKU = new EventEmitter<SkuTaskDetail>();

  getProducedQty(size: any): number {
    return Number(size.completedQty) + Number(size.rejectedQty) + Number(size.wasteQty);
  }

  // true si el renglón es un SKU real (no el placeholder de emptySize()).
  // OP normal lo identifica por skuRowId != 0; OPT vía production-orders/processes
  // no tiene skuRowId real (sale en 0 a propósito — ver OPStampingService) y
  // usa itemId (GUID) en su lugar, así que cualquiera de los dos cuenta.
  hasRealSku(size: SkuDetail): boolean {
    return size.skuRowId !== 0 || !!size.itemId;
  }

  getButtonIntent(size: any): ButtonBaseType {
    if (this.getProducedQty(size) === size.orderedQty) return 'cancel';
    if (size.hasOpenRecords === true) return 'action';
    if (this.getProducedQty(size) > 0) return 'danger';
    return 'label';
  }

  selectSKU(docType: string, docNumber: number, skuRowId: number) {
    this.loaderService.showLoader();
    this.poService.getSkuDetail(docType, docNumber, skuRowId)
      .pipe(finalize(() => this.loaderService.hideLoader()))
      .subscribe({
        next: (sku) => {
          this.onSelectSKU.emit(sku);
        },
      })
  }
}
