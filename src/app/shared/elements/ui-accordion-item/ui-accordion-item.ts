import { Component, EventEmitter, Output, input } from '@angular/core';
import { UiIcon } from '../ui-icon/ui-icon';

@Component({
  selector: 'app-ui-accordion-item',
  imports: [UiIcon],
  templateUrl: './ui-accordion-item.html',
  styleUrl: './ui-accordion-item.css',
})
export class UiAccordionItem {
  readonly expanded = input(false);
  @Output() toggle = new EventEmitter<void>();
}
