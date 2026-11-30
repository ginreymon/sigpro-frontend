import { Injectable, signal } from '@angular/core';
import { StampingRecord } from '../../models/stamping/stamping-record';

// Estado global en memoria (no persiste) para los registros de estampación
// capturados en shift-cycles-manual: ese flujo no llama a ningún endpoint al
// guardar (ver ShiftCyclesManual.saveStamping), así que aquí se acumulan con
// la misma forma que tendría el POST a /api/v1/stamping/stamping-records/ el
// día que se conecte el guardado real. Mismo patrón que
// ManualProductionRecordsStore, para el flujo de estampación.
@Injectable({ providedIn: 'root' })
export class ManualStampingRecordsStore {
  private readonly _records = signal<Partial<StampingRecord>[]>([]);
  readonly records = this._records.asReadonly();

  // Display-only labels (never sent to the backend) so the pending bar and the
  // confirmation modal can name each queued record's order and reference.
  private readonly _orderLabels = signal<Record<string, string>>({});
  private readonly _referenceLabels = signal<Record<number, string>>({});
  readonly orderLabels = this._orderLabels.asReadonly();
  readonly referenceLabels = this._referenceLabels.asReadonly();

  rememberOrder(opType: string, opNumber: number, label: string): void {
    this._orderLabels.update((labels) => ({ ...labels, [`${opType} ${opNumber}`]: label }));
  }

  rememberReference(samId: number, label: string): void {
    this._referenceLabels.update((labels) => ({ ...labels, [samId]: label }));
  }

  add(record: Partial<StampingRecord>): void {
    this._records.update((records) => [...records, record]);
  }

  removeAt(index: number): void {
    this._records.update((records) => records.filter((_, i) => i !== index));
  }

  clear(): void {
    this._records.set([]);
  }
}
