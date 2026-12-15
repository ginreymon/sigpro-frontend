import { Component, computed, input, output } from '@angular/core';
import { CELL_SELECTED_CLASSES, CELL_SELECTED_PARTIAL_CLASSES, CELL_STATE_CLASSES, SkuCellState } from './sku-cell-style';

// SKU box shared by the integration matrix and the production orders grid: state color, diagonal slash,
// quantity top-left (to integrate / produced) and ordered quantity bottom-right.
@Component({
  selector: 'app-ui-sku-cell',
  templateUrl: './ui-sku-cell.html',
})
export class UiSkuCell {
  readonly state = input.required<SkuCellState>();
  readonly top = input.required<number>();
  readonly ordered = input.required<number>();
  readonly label = input('');
  readonly selected = input(false);
  // Pickable cell: shows pointer/pressed state. Not selectable = display only.
  readonly selectable = input(false);
  // Clickable without being selectable (e.g. opens the SKU detail); `selectable` implies it.
  readonly actionable = input(false);
  // Saved priority position shown as a badge; null = no badge (0 is a valid position).
  readonly priority = input<number | null>(null);
  readonly activate = output<void>();

  protected readonly interactive = computed(() => this.selectable() || this.actionable());

  protected readonly classes = computed(() => {
    const base = CELL_STATE_CLASSES[this.state()];
    if (this.selectable() && this.selected()) return this.state() === 'partial' ? CELL_SELECTED_PARTIAL_CLASSES : CELL_SELECTED_CLASSES;
    return this.interactive() ? `${base} cursor-pointer` : base;
  });
}
