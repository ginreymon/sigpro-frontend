import { Component, input, output } from '@angular/core';
import { UiButton } from '../ui-button/ui-button';

/** Previous / Next / Finish actions. The parent validates the step on `next` / `finish` and decides whether to advance. */
@Component({
  selector: 'app-ui-step-navigation',
  imports: [UiButton],
  template: `
    <div class="flex items-center justify-between gap-2">
      <app-ui-button intent="cancel" [disabled]="isFirst() || busy()" (onClick)="previous.emit()">
        {{ previousLabel() }}
      </app-ui-button>
      @if (isLast()) {
        <app-ui-button intent="accept" [disabled]="busy()" (onClick)="finish.emit()">
          {{ finishLabel() }}
        </app-ui-button>
      } @else {
        <app-ui-button intent="accept" [disabled]="busy()" (onClick)="next.emit()">
          {{ nextLabel() }}
        </app-ui-button>
      }
    </div>
  `,
  host: { class: 'block' },
})
export class UiStepNavigation {
  readonly isFirst = input(false);
  readonly isLast = input(false);
  /** Disables every action, e.g. while saving. */
  readonly busy = input(false);
  readonly previousLabel = input('Atrás');
  readonly nextLabel = input('Siguiente');
  readonly finishLabel = input('Finalizar');
  readonly previous = output<void>();
  readonly next = output<void>();
  readonly finish = output<void>();
}
