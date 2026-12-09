import { Component } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { TABLE_FRAME, TABLE_HEAD, TABLE_HEAD_CELL, TABLE_HEAD_ROW } from '../../../table/table-head-style';
import { UiSkuCell } from '../../../../elements/ui-sku-cell/ui-sku-cell';
import { CELL_STATE_LABELS } from '../../../../elements/ui-sku-cell/sku-cell-style';
import { skuProductionState } from '../../../../../common/functions/sku-state';
import { SkuDetail } from '../../../../../models/production/sku-detail';
import { UiTooltipFixed } from '../../../../elements/ui-tooltip-fixed/ui-tooltip-fixed';
import { UiIcon } from '../../../../elements/ui-icon/ui-icon';
import { TableColumnFilter } from '../../../table/table-column-filter/table-column-filter';
import { ProductionOrdersTable } from '../production-orders-table/production-orders-table';
import { HeaderLabel } from './header-label';

// Same data, filter, totals, transpose and selection logic as ProductionOrdersTable (inherited);
// only the template differs: headers use HeaderLabel so long names never distort the table.
@Component({
  selector: 'app-production-orders-grid',
  imports: [UiSkuCell, UiTooltipFixed, UiIcon, TableColumnFilter, NgTemplateOutlet, HeaderLabel],
  templateUrl: './production-orders-grid.html',
})
export class ProductionOrdersGrid extends ProductionOrdersTable {
  protected readonly headCell = TABLE_HEAD_CELL;
  protected readonly headRow = TABLE_HEAD_ROW;
  protected readonly headBg = TABLE_HEAD.bg;
  protected readonly frame = TABLE_FRAME;
  protected readonly skuState = skuProductionState;

  protected skuLabel(sku: SkuDetail): string {
    return `${CELL_STATE_LABELS[skuProductionState(sku)]} · producido ${this.getProducedQty(sku)} / ordenado ${sku.orderedQty}`;
  }
}
