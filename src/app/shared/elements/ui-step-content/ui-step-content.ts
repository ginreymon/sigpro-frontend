import { Component, input } from '@angular/core';

/** Wraps the fields of one step. Only the active step's content is rendered; the parent keeps owning the form. */
@Component({
  selector: 'app-ui-step-content',
  template: `
    @if (active()) {
      <section role="region" [attr.aria-label]="label()" class="motion-safe:animate-[step-in_200ms_ease-out]">
        <ng-content />
      </section>
    }
  `,
  host: { class: 'block' },
})
export class UiStepContent {
  readonly active = input(false);
  readonly label = input<string | null>(null);
}
