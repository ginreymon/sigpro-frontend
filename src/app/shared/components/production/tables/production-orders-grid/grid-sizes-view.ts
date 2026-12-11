import { ChangeDetectionStrategy, Component, computed, input, output, TemplateRef } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { ColorRowDetail } from '../../../../../models/production/color-row-detail';
import { SkuDetail } from '../../../../../models/production/sku-detail';
import { TABLE_HEAD, TABLE_HEAD_CELL, TABLE_HEAD_ROW } from '../../../table/table-head-style';
import { UiIcon } from '../../../../elements/ui-icon/ui-icon';
import { ProductionTableCustomColumn } from '../production-orders-table/production-table-custom-column';
import { HeaderLabel } from './header-label';
import {
  DATA_CELL, FIRST_CELL, GridCellToggle, GridTemplateMap, TOTAL_CELL, customKey, gridLayout,
  interactiveCellCls, interactiveHeaderCls, isCellSelected, isColumnSelected, isRowSelected, sizeKey,
} from './grid-view';

// Sizes view: one row per size (and custom column), colors as columns. Same data, filter and
// selection as the colors view; presentational only.
@Component({
  selector: 'app-grid-sizes-view',
  imports: [NgTemplateOutlet, UiIcon, HeaderLabel],
  templateUrl: './grid-sizes-view.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GridSizesView {
  readonly colors = input.required<ColorRowDetail[]>();
  readonly sizes = input.required<string[]>();
  readonly totalBySizes = input.required<SkuDetail[]>();
  readonly grandTotal = input.required<SkuDetail>();
  readonly colorsTotal = input.required<SkuDetail>();
  readonly customColumns = input<ProductionTableCustomColumn[]>([]);
  readonly sizeTooltipLabel = input('Talla');
  readonly hideTotalColumn = input(false);
  readonly hideSizeColumns = input(false);
  readonly interactive = input(false);
  readonly selection = input<ReadonlySet<string>>(new Set());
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

  // Row keys (sizes then custom columns): the same keys the colors view uses for its columns.
  private readonly columnKeys = computed(() => [
    ...(this.hideSizeColumns() ? [] : this.sizes().map(sizeKey)),
    ...this.customColumns().map(customKey),
  ]);
  protected readonly minWidth = computed(() => gridLayout.minWidth(this.colors().length));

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
