import { Injectable, signal } from '@angular/core';
import { ProductionRecordContext } from '../../models/production/production-record-context';

@Injectable({
  providedIn: 'root',
})
export class QuantityModalService {
  private readonly _visible = signal(false);
  readonly visible = this._visible.asReadonly();
  editRecord = signal<ProductionRecordContext | null>(null);  

  open() {
    this._visible.set(true);
  }

  openForEdit(record: ProductionRecordContext) {
    this.editRecord.set(record);    
    this.open();
  }

  close() {
    this.editRecord.set(null); 
    this._visible.set(false);
  }
}
