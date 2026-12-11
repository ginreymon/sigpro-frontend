import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { UiButton } from '../ui-button/ui-button';
import { UiIcon } from '../ui-icon/ui-icon';

// Presentational "Send priorities" button shared by the orders grid and the satellite order list.
// Each caller owns its state and handler; this component only renders it, so look and states never drift.
@Component({
  selector: 'app-ui-send-priorities-button',
  imports: [UiButton, UiIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'shrink-0 max-sm:block' },
  template: `
    <app-ui-button
      [title]="title()"
      intent="accept"
      [classNames]="compact() ? 'min-h-9 !px-2.5 !text-xs gap-1.5' : 'min-h-11 w-full sm:w-auto'"
      [disabled]="disabled()"
      [attr.aria-busy]="busy()"
      (onClick)="activate.emit()">
      <app-ui-icon iconName="upload" [class]="(compact() ? 'h-4 w-4' : 'h-5 w-5') + (busy() ? ' animate-pulse' : '')"></app-ui-icon>
      {{ busy() ? busyLabel() : status() === 'error' ? 'Reintentar envío' : 'Enviar prioridades' }}
    </app-ui-button>
  `,
})
export class UiSendPrioritiesButton {
  // Toolbar size: same height, padding and font as the selection counter chip.
  compact = input(false);
  disabled = input(false);
  busy = input(false);
  status = input<'ok' | 'error' | null>(null);
  busyLabel = input('Enviando...');
  title = input('Enviar las prioridades de órdenes al satélite');

  activate = output<void>();
}
