import { Component, input } from '@angular/core';

@Component({
  selector: 'app-ui-error-message',
  imports: [],
  templateUrl: './ui-error-message.html',
  styleUrl: './ui-error-message.css',
})
export class UiErrorMessage {
  /** Lets the invalid control reference this message through aria-describedby. */
  readonly id = input<string | null>(null);

}
