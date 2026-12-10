import { Component, Output, EventEmitter, input } from '@angular/core';

@Component({
  selector: 'app-ui-form-action-btn',
  imports: [],
  templateUrl: './ui-form-action-btn.html',
  styleUrl: './ui-form-action-btn.css',
})
export class UiFormActionBtn {
  readonly disabled = input<boolean>(false);
  @Output() btnClick = new EventEmitter<void>();
  readonly type = input<string>('submit');
  /** Tooltip describing the action; also used as accessible name. */
  readonly title = input<string | null>(null);

  onClick() {
    this.btnClick.emit();
  }
}
