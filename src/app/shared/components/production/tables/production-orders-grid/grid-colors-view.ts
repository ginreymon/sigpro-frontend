import { ChangeDetectionStrategy, Component, computed, input, output, TemplateRef } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { ColorRowDetail } from '../../../../../models/production/color-row-detail';
import { SkuDetail } from '../../../../../models/production/sku-detail';
import { TABLE_HEAD, TABLE_HEAD_CELL, TABLE_HEAD_ROW } from '../../../table/table-head-style';
import { UiIcon } from '../../../../elements/ui-icon/ui-icon';
import { ProductionTableCustomColumn } from '../production-orders-table/production-table-custom-column';
import type { SelectionMode } from '../production-orders-table/production-orders-table';
import { HeaderLabel } from './header-label';
import {
  DATA_CELL, FIRST_CELL, GridCellToggle, GridTemplateMap, NO_ORDER, TOTAL_CELL, colorSelectionOrder, columnSelectionOrder, customKey, gridLayout,
  interactiveCellCls, interactiveHeaderCls, isCellSelected, isColumnSelected, isRowSelected, sizeKey,
} from './grid-view';

// Colors view: one row per color, sizes (and custom columns) as columns. Presentational only:
// data, filter state and selection come from the grid shell.
@Component({
  selector: 'app-grid-colors-view',
  imports: [NgTemplateOutlet, UiIcon, HeaderLabel],
  templateUrl: './grid-colors-view.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GridColorsView {
  readonly colors = input.required<ColorRowDetail[]>();
  readonly sizes = input.required<string[]>();
  readonly totalBySizes = input.required<SkuDetail[]>();
  readonly grandTotal = input.required<SkuDetail>();
  readonly colorsTotal = input.required<SkuDetail>();
  readonly customColumns = input<ProductionTableCustomColumn[]>([]);
  readonly colorColumnLabel = input('Color SKU');
  readonly sizeTooltipLabel = input('Talla');
  readonly headerTooltips = input(true);
  readonly hideTotalColumn = input(false);
  readonly hideSizeColumns = input(false);
  readonly interactive = input(false);
  // Tooltip of the data cells; the grid switches it while the reorder modal can be opened.
  readonly cellTitle = input('Seleccionar celda');
  readonly selection = input<ReadonlySet<string>>(new Set());
  readonly selectionMode = input<SelectionMode>('none');
  readonly filterActive = input(false);
  readonly sizeCell = input.required<TemplateRef<any>>();
  readonly customCell = input.required<TemplateRef<any>>();
  readonly templateMap = input.required<GridTemplateMap>();

  readonly cellToggle = output<GridCellToggle>();
  readonly rowToggle = output<string>();
  readonly columnToggle = output<string>();
  readonly filterClick = output<MouseEvent>();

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

  protected readonly columnKeys = computed(() => [
    ...(this.hideSizeColumns() ? [] : this.sizes().map(sizeKey)),
    ...this.customColumns().map(customKey),
  ]);
  protected readonly dataCols = computed(() => this.columnKeys().length);
  protected readonly minWidth = computed(() => gridLayout.minWidth(this.dataCols()));

  // Selection sequence of the fully selected rows (colors) and columns (sizes / custom).
  // Only the one matching the active selection mode is filled, so a full-table selection never shows both.
  protected readonly rowOrder = computed(() =>
    this.selectionMode() === 'row' ? colorSelectionOrder(this.selection(), this.columnKeys()) : NO_ORDER);
  protected readonly columnOrder = computed(() =>
    this.selectionMode() === 'column' ? columnSelectionOrder(this.selection(), this.colors()) : NO_ORDER);

  protected cellCls(color: string, key: string): string {
    return interactiveCellCls(this.interactive(), isCellSelected(this.selection(), color, key));
  }

  protected rowCls(color: string): string {
    return interactiveHeaderCls(this.interactive(), isRowSelected(this.selection(), color, this.columnKeys()));
  }

  protected columnCls(key: string): string {
    return interactiveHeaderCls(this.interactive(), isColumnSelected(this.selection(), this.colors(), key));
  }
}
