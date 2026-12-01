import { Component, input, output } from '@angular/core';
import { UiIcon } from '../ui-icon/ui-icon';

/** "Solo seleccionados (n)" pill toggle shared by the employee picker and the additional times tab. */
@Component({
  selector: 'app-ui-selected-filter-button',
  imports: [UiIcon],
  templateUrl: './ui-selected-filter-button.html',
})
export class UiSelectedFilterButton {
  readonly selected = input(false);
  readonly selectedCount = input(0);
  readonly title = input('');
  /** Shows the check only while selected (the dimmed check of the inactive state is hidden). */
  readonly hideIconWhenInactive = input(false);
  readonly onToggle = output<void>();
}
