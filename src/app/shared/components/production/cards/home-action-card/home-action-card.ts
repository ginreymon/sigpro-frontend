import { Component, EventEmitter, Input, Output } from '@angular/core';
import { UiIcon } from '../../../../elements/ui-icon/ui-icon';
import { UiButton } from '../../../../elements/ui-button/ui-button';

/** "Acciones" section of the process homes: start/continue the shift and, when allowed, open the area panel. */
@Component({
  selector: 'app-home-action-card',
  imports: [UiIcon, UiButton],
  host: { class: 'block' },
  templateUrl: './home-action-card.html',
})
export class HomeActionCard {
  @Input() loading = false;
  @Input() hasPending = false;
  @Input() idleText = '';
  /** Label of the area panel button; null hides it (user without access). */
  @Input() panelLabel: string | null = null;
  @Output() action = new EventEmitter<void>();
  @Output() panel = new EventEmitter<void>();
}
