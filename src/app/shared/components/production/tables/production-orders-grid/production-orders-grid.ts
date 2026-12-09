import { Component } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { UiTableButton } from '../../../../elements/ui-table-button/ui-table-button';
import { UiTooltipFixed } from '../../../../elements/ui-tooltip-fixed/ui-tooltip-fixed';
import { UiTooltip } from '../../../../elements/ui-tooltip/ui-tooltip';
import { UiIcon } from '../../../../elements/ui-icon/ui-icon';
import { TableColumnFilter } from '../../../table/table-column-filter/table-column-filter';
import { ProductionOrdersTable } from '../production-orders-table/production-orders-table';
import { HeaderLabel } from './header-label';

// Same data, filter, totals, transpose and selection logic as ProductionOrdersTable (inherited);
// only the template differs: headers use HeaderLabel so long names never distort the table.
@Component({
  selector: 'app-production-orders-grid',
  imports: [UiTableButton, UiTooltipFixed, UiTooltip, UiIcon, TableColumnFilter, NgTemplateOutlet, HeaderLabel],
  templateUrl: './production-orders-grid.html',
})
export class ProductionOrdersGrid extends ProductionOrdersTable {}
