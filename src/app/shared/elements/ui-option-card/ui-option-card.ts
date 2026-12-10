import { Component, EventEmitter, Input, Output, input } from '@angular/core';

@Component({
  selector: 'app-ui-option-card',
  imports: [],
  templateUrl: './ui-option-card.html',
  styleUrl: './ui-option-card.css',
})
export class UiOptionCard {
  readonly obj = input<any>(null);
  @Input() selected = false;
  readonly disabled = input(false);
  @Output() onToggle = new EventEmitter<any>();

  toggleHandler() {
    if (this.disabled()) return;

    this.selected = !this.selected;
    this.onToggle.emit(this.obj());
  }
}
