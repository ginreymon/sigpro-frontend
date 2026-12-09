import { Component, inject } from '@angular/core';
import { map, Observable } from 'rxjs';
import { BaseProductionOrderPage } from '../../../common/classes/base-production-order-page';
import { ProductionOrder } from '../../../models/production/production-order';
import { WorkSpaceLayout } from '../../../layouts/work-space-layout/work-space-layout';
import { OrderHeader } from '../../../shared/components/production/cards/order-header/order-header';
import { ProductionOrdersTable } from '../../../shared/components/production/tables/production-orders-table/production-orders-table';
import { UiButton } from '../../../shared/elements/ui-button/ui-button';
import { UiIcon } from '../../../shared/elements/ui-icon/ui-icon';
import { ProductionOrderService } from '../../../services/production/production-order-service';

/**
 * Read-only OP detail for a satellite, at `/satellites/:uuid/production-orders/:type/:number`.
 * Identity comes only from the route path (opaque public UUID, doc type, number), so direct
 * navigation and refresh work. The backend decides whether the OP may be shown for that satellite.
 */
@Component({
  selector: 'app-satellite-order-detail',
  imports: [WorkSpaceLayout, OrderHeader, ProductionOrdersTable, UiButton, UiIcon],
  templateUrl: './satellite-order-detail.html',
})
export class SatelliteOrderDetail extends BaseProductionOrderPage {
  protected override loadExtras = false;

  private orderService = inject(ProductionOrderService);
  private satelliteId = '';

  protected override orderLoader = (docType: string, docNumber: number): Observable<ProductionOrder | null> =>
    this.orderService
      .getSatelliteOrderDetail(this.satelliteId, docType, docNumber)
      .pipe(map((order) => (Array.isArray(order) ? null : (order as ProductionOrder))));

  protected override loadDocumentFromRoute(): void {
    this.productionOrder.set(null);
    this.route.paramMap.subscribe((params) => {
      this.satelliteId = params.get('uuid') ?? '';
      const docType = params.get('type');
      const docNumber = Number(params.get('number'));
      this.beforeLoad();
      if (!this.satelliteId || !docType || !Number.isFinite(docNumber)) {
        this.productionOrder.set(null);
        this.isLoading.set(false);
        return;
      }
      this.loadContext(docType, docNumber);
    });
  }

  // The URL already carries the order: do not rewrite it with query params like the base page does.
  override setDocument(doc: ProductionOrder | null): void {
    this.productionOrder.set(doc);
    this.contextService.updateOrder(doc);
  }

  goBack(): void {
    this.router.navigate(['/satellites/priorities', this.satelliteId]);
  }
}
