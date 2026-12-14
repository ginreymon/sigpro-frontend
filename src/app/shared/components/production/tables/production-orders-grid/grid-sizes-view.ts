import { ChangeDetectionStrategy, Component, computed, input, model, output, TemplateRef, viewChild } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { ColorRowDetail } from '../../../../../models/production/color-row-detail';
import { SkuDetail } from '../../../../../models/production/sku-detail';
import { TABLE_HEAD, TABLE_HEAD_CELL, TABLE_HEAD_ROW } from '../../../table/table-head-style';
import { UiIcon } from '../../../../elements/ui-icon/ui-icon';
import { TableColumnFilter } from '../../../table/table-column-filter/table-column-filter';
import { emptySize, sumInto } from '../production-orders-table/color-size-matrix';
import { ProductionTableCustomColumn } from '../production-orders-table/production-table-custom-column';
import type { SelectionMode } from '../production-orders-table/production-orders-table';
import { HeaderLabel } from './header-label';
import {
  DATA_CELL, FIRST_CELL, GridCellToggle, GridTemplateMap, NO_ORDER, TOTAL_CELL, colorSelectionOrder, columnSelectionOrder, customKey, gridLayout,
  interactiveCellCls, interactiveHeaderCls, isCellSelected, isColumnSelected, isRowSelected, sizeKey,
} from './grid-view';

// Sizes view: one row per size (and custom column), colors as columns. It owns a size filter
// (the colors view filters colors); the filter state lives in the shell so it survives the view switch.
@Component({
  selector: 'app-grid-sizes-view',
  imports: [NgTemplateOutlet, UiIcon, HeaderLabel, TableColumnFilter],
  templateUrl: './grid-sizes-view.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GridSizesView {
  readonly colors = input.required<ColorRowDetail[]>();
  readonly sizes = input.required<string[]>();
  readonly totalBySizes = input.required<SkuDetail[]>();
  readonly grandTotal = input.required<SkuDetail>();
  readonly customColumns = input<ProductionTableCustomColumn[]>([]);
  readonly sizeTooltipLabel = input('Talla');
  readonly headerTooltips = input(true);
  readonly hideTotalColumn = input(false);
  readonly hideSizeColumns = input(false);
  readonly interactive = input(false);
  // Tooltip of the data cells; the grid switches it while the reorder modal can be opened.
  readonly cellTitle = input('Seleccionar celda');
  readonly selection = input<ReadonlySet<string>>(new Set());
  readonly selectionMode = input<SelectionMode>('none');
  // Sizes checked in the size filter; empty = all sizes.
  readonly selectedSizes = model<ReadonlySet<string>>(new Set());
  readonly sizeCell = input.required<TemplateRef<any>>();
  readonly customCell = input.required<TemplateRef<any>>();
  readonly templateMap = input.required<GridTemplateMap>();

  readonly cellToggle = output<GridCellToggle>();
  readonly rowToggle = output<string>();
  readonly columnToggle = output<string>();

  protected readonly headCell = TABLE_HEAD_CELL;
  protected readonly headRow = TABLE_HEAD_ROW;
  protected readonly headBg = TABLE_HEAD.bg;
  protected readonly firstCell = FIRST_CELL;
  protected readonly dataCell = DATA_CELL;
  protected readonly totalCell = TOTAL_CELL;
  protected readonly firstColRem = gridLayout.firstCol;
  protected readonly totalColRem = gridLayout.totalCol;
  protected readonly sizeKey = sizeKey;
  protected readonly customKey = customKey;

  // Row keys (sizes then custom columns): the same keys the colors view uses for its columns.
  private readonly columnKeys = computed(() => [
    ...(this.hideSizeColumns() ? [] : this.sizes().map(sizeKey)),
    ...this.customColumns().map(customKey),
  ]);
  private readonly filterPanel = viewChild.required(TableColumnFilter);
  private filterOpen = false;

  protected readonly filterActive = computed(() => this.selectedSizes().size > 0);
  // Visible sizes with their index in the full size list (cells are looked up by that index).
  protected readonly sizeRows = computed(() => {
    const sel = this.selectedSizes();
    return this.sizes().map((size, i) => ({ size, i })).filter((r) => sel.size === 0 || sel.has(r.size));
  });
  // Footer totals follow the size filter; unfiltered they keep the backend per-color totals.
  protected readonly colorTotals = computed(() => this.colors().map((c) =>
    this.filterActive() ? this.sizeRows().reduce((n, r) => n + (c.skus[r.i]?.orderedQty ?? 0), 0) : c.totals.orderedQty));
  protected readonly footerTotal = computed(() =>
    this.filterActive() ? this.colorTotals().reduce((a, b) => a + b, 0) : this.grandTotal().orderedQty);
  protected readonly colorsTotal = computed(() => {
    const total = emptySize('');
    this.colors().forEach((c) => sumInto(total, c.totals));
    return total;
  });

  protected readonly isSizeChecked = (value: any): boolean => this.selectedSizes().has(value);

  protected toggleFilter(event: MouseEvent): void {
    event.stopPropagation();
    if (this.filterOpen) {
      this.filterPanel().close();
      return;
    }
    this.filterOpen = true;
    this.filterPanel().open(event.currentTarget as HTMLElement);
  }

  protected toggleSize(value: string): void {
    const next = new Set(this.selectedSizes());
    if (!next.delete(value)) next.add(value);
    this.selectedSizes.set(next);
  }

  protected clearFilter(): void {
    this.selectedSizes.set(new Set());
    this.filterPanel().close();
  }

  protected onFilterClosed(): void {
    this.filterOpen = false;
  }

  protected readonly minWidth = computed(() => gridLayout.minWidth(this.colors().length));

  // Selection sequence of the fully selected color headers and size/custom rows.
  // Only the one matching the active selection mode is filled, so a full-table selection never shows both.
  protected readonly colorOrder = computed(() =>
    this.selectionMode() === 'row' ? colorSelectionOrder(this.selection(), this.columnKeys()) : NO_ORDER);
  protected readonly lineOrder = computed(() =>
    this.selectionMode() === 'column' ? columnSelectionOrder(this.selection(), this.colors()) : NO_ORDER);

  protected cellCls(color: string, key: string): string {
    return interactiveCellCls(this.interactive(), isCellSelected(this.selection(), color, key));
  }

  protected colorCls(color: string): string {
    return interactiveHeaderCls(this.interactive(), isRowSelected(this.selection(), color, this.columnKeys()));
  }

  protected lineCls(key: string): string {
    return interactiveHeaderCls(this.interactive(), isColumnSelected(this.selection(), this.colors(), key));
  }
}
