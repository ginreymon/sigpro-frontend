import { Component, EventEmitter, Input, Output, inject } from '@angular/core';
import { Location, NgClass, TitleCasePipe } from '@angular/common';
import { UiModalBadge } from '../../../elements/ui-modal-badge/ui-modal-badge';
import { UiIcon } from '../../../elements/ui-icon/ui-icon';
import { UiTooltipFixed } from '../../../elements/ui-tooltip-fixed/ui-tooltip-fixed';
import { DialogFocus } from '../../../../directives/dialog-focus';
import { ModalPurpose } from '../../../../common/const/modal-purpose';

@Component({
  selector: 'app-box-layout',
  imports: [DialogFocus, TitleCasePipe, NgClass, UiModalBadge, UiIcon, UiTooltipFixed],
  templateUrl: './box-layout.html',
  styleUrl: './box-layout.css',
})
export class BoxLayout {
  private static nextId = 0;
  protected readonly titleId = `box-title-${BoxLayout.nextId++}`;
  @Input() message: string | null = null;
  @Input() title: string | null = null;
  // Purpose badge (REGISTRAR, CONFIRMAR...); omitted = no badge.
  @Input() purpose: ModalPurpose | null = null;
  @Input() transparent = false;
  @Input() zClass = 'z-50';
  @Input() classNames: string | null = null;
  @Output() onRestoreClick = new EventEmitter<void>();

  // Opt-in back button in the backdrop (top-left corner of the screen).
  @Input() showBack = false;
  @Input() backSize: 'normal' | 'small' = 'normal';
  @Input() backLabel = 'Volver a la página anterior';
  // Handle it yourself by listening; with no listener it goes back in browser history.
  @Output() onBackClick = new EventEmitter<void>();

  private location = inject(Location);
  // Nothing to go back to (e.g. page opened directly in a new tab).
  protected canGoBack = window.history.length > 1;

  protected goBack(event: Event): void {
    event.stopPropagation(); // do not trigger the backdrop's restore click
    if (this.onBackClick.observed) this.onBackClick.emit();
    else if (this.canGoBack) this.location.back();
  }
}
