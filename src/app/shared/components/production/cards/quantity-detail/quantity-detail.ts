import { Component, inject, Input, OnChanges, signal } from '@angular/core';
import { ProductionOrderService } from '../../../../../services/production/production-order-service';
import { SkuRecordItem, SkuTaskDetail } from '../../../../../models/production/sku-task-detail';
import { UpperCasePipe } from '@angular/common';
import { UiIcon } from '../../../../elements/ui-icon/ui-icon';

@Component({
  selector: 'app-quantity-detail',
  imports: [UpperCasePipe, UiIcon],
  templateUrl: './quantity-detail.html',
})
export class QuantityDetail implements OnChanges {
  @Input() selectedSKU: SkuTaskDetail | null = null;

  private poService = inject(ProductionOrderService);
  /** Records fetched here only when the parent's SKU came without them. */
  private fetched = signal<SkuRecordItem[] | null>(null);
  protected loading = signal(false);
  protected error = signal(false);

  ngOnChanges() {
    if (this.selectedSKU && !this.selectedSKU.records) this.load();
  }

  protected load() {
    const sku = this.selectedSKU;
    if (!sku) return;
    this.loading.set(true);
    this.error.set(false);
    this.poService.getSkuDetail(sku.opType, sku.opNumber, sku.skuRowId).subscribe({
      next: (d) => { this.fetched.set(d.records ?? []); this.loading.set(false); },
      error: () => { this.error.set(true); this.loading.set(false); },
    });
  }

  get cards() {
    if (!this.selectedSKU) return [];
    return [
      { title: 'Completadas', data: this.selectedSKU.completedQty ?? '' },
      { title: 'Saldos', data: this.selectedSKU.rejectedQty ?? '', error: true },
      { title: 'Bajas', data: this.selectedSKU.wasteQty ?? '', error: true },
    ];
  }

  /** Finished records only (an open record has no end time yet), newest first. */
  get records(): SkuRecordItem[] {
    return [...(this.selectedSKU?.records ?? this.fetched() ?? [])]
      .filter((r) => r.endTime)
      .sort((a, b) => new Date(b.endTime!).getTime() - new Date(a.endTime!).getTime());
  }

  formatEnd(iso: string | null): string {
    if (!iso) return '-';
    return new Date(iso).toLocaleString('es-CO', {
      day: '2-digit', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit', hour12: false,
    });
  }
}
