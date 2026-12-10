import { Component, EventEmitter, Input, Output } from '@angular/core';
import { UiIcon } from '../../../elements/ui-icon/ui-icon';

// Shared empty state for tables: "no records" or "no matches for the current filters".
@Component({
  selector: 'app-table-empty-state',
  imports: [UiIcon],
  templateUrl: './table-empty-state.html',
  styleUrl: './table-empty-state.css',
})
export class TableEmptyState {
  // True when rows exist (or a search is active) but filters hide them all.
  @Input() filtered: boolean = false;
  // Shows the "clear filters" button (only meaningful when filtered).
  @Input() clearable: boolean = false;
  @Output() onClear = new EventEmitter<void>();
}
