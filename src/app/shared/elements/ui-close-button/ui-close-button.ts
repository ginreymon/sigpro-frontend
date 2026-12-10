import { Component, EventEmitter, Output, input } from '@angular/core';
import { UiIcon } from '../ui-icon/ui-icon';

@Component({
  selector: 'app-ui-close-button',
  imports: [UiIcon],
  templateUrl: './ui-close-button.html',
  styleUrl: './ui-close-button.css',
})
export class UiCloseButton {
  @Output() onClose = new EventEmitter<void>();
  readonly className = input<string | null>(null);
  /** Accessible name announced by screen readers. */
  readonly label = input('Cerrar');

  close() {
    this.onClose.emit();
  }
}
