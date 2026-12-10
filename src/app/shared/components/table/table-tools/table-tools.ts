import { Component, EventEmitter, Input, Output, ViewChild } from '@angular/core';
import { Searcher } from '../../form-controls/searcher/searcher';
import { UiIcon } from '../../../elements/ui-icon/ui-icon';
import { UiButton } from '../../../elements/ui-button/ui-button';
import { TableToolsButtons, TableToolsButtonType } from '../../../../common/interfaces/table-tools-buttons';

@Component({
  selector: 'app-table-tools',
  imports: [Searcher, UiButton, UiIcon],
  templateUrl: './table-tools.html',
  styleUrl: './table-tools.css',
})
export class TableTools {
  @Output() onSearch = new EventEmitter<string>();
  @Output() onClick = new EventEmitter<TableToolsButtonType>();
  @Input() live: boolean = false;
  @Input() searchPlaceholder: string = 'Buscar';
  @Input() tableToolsButtons: TableToolsButtons = {
    filter: { enabled: false },
    columns: { enabled: false },
    export: { enabled: false },
    addItem: { enabled: false },
  };

  @ViewChild(Searcher) private searcher?: Searcher;

  // Empties the search box and re-emits an empty search.
  clearSearch() {
    this.searcher?.clear();
  }

  searchHandler(value: string) {
    this.onSearch.emit(value);
  }

  actionHandler(type: TableToolsButtonType) {
    this.onClick.emit(type);
  }
}
