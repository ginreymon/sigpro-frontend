import { Component, computed, Input, signal } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { TABLE_FRAME } from '../../../table/table-head-style';
import { UiSkuCell } from '../../../../elements/ui-sku-cell/ui-sku-cell';
import { CELL_STATE_LABELS } from '../../../../elements/ui-sku-cell/sku-cell-style';
import { skuProductionState } from '../../../../../common/functions/sku-state';
import { SkuDetail } from '../../../../../models/production/sku-detail';
import { UiTooltipFixed } from '../../../../elements/ui-tooltip-fixed/ui-tooltip-fixed';
import { UiIcon } from '../../../../elements/ui-icon/ui-icon';
import { TableColumnFilter } from '../../../table/table-column-filter/table-column-filter';
import { ProductionOrdersTable } from '../production-orders-table/production-orders-table';
import { GridColorsView } from './grid-colors-view';
import { GridSizesView } from './grid-sizes-view';
import { selectedUnits, summarizeSelection, reorderSelection } from './grid-selection';
import { GridReorderModal, ReorderItem } from './grid-reorder-modal';
import { colorSelectionOrder, columnSelectionOrder, customKey, isCellSelected } from './grid-view';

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
