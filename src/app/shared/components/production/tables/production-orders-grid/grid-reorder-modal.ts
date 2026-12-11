import { Component, input, OnInit, output, signal } from '@angular/core';
import { ModalLayout } from '../../../layout/modal-layout/modal-layout';
import { UiIcon } from '../../../../elements/ui-icon/ui-icon';

export interface ReorderItem {
  key: string;
  label: string;
}

// Lets the user rearrange the selected lines (colors or columns) by drag and drop or with the arrows.
// Presentational: it emits the new key order and never touches the selection itself.
@Component({
  selector: 'app-grid-reorder-modal',
  imports: [ModalLayout, UiIcon],
  templateUrl: './grid-reorder-modal.html',
})
export class GridReorderModal implements OnInit {
  readonly items = input.required<ReorderItem[]>();
  readonly kind = input('líneas');
  readonly itemName = input('línea'); // singular of `kind`, used in the subtitle
  readonly applied = output<string[]>();
  readonly cancelled = output<void>();

  protected readonly list = signal<ReorderItem[]>([]);
  protected readonly dragIndex = signal<number | null>(null);

  ngOnInit(): void {
    this.list.set([...this.items()]);
  }

  protected move(from: number, to: number): void {
    if (to < 0 || to >= this.list().length || from === to) return;
    const next = [...this.list()];
    next.splice(to, 0, next.splice(from, 1)[0]);
    this.list.set(next);
  }

  protected onDrop(event: DragEvent, to: number): void {
    event.preventDefault();
    const from = this.dragIndex();
    this.dragIndex.set(null);
    if (from !== null) this.move(from, to);
  }

  protected apply(): void {
    this.applied.emit(this.list().map((i) => i.key));
  }
}
