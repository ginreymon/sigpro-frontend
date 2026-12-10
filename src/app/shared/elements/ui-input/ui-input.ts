import { Component, forwardRef, input } from '@angular/core';
import { NG_VALUE_ACCESSOR } from '@angular/forms';
import { BaseControlValueAccessor } from '../../../common/classes/base-control-value-accessor';

@Component({
  selector: 'app-ui-input',
  imports: [],
  templateUrl: './ui-input.html',
  styleUrl: './ui-input.css',
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => UiInput),
      multi: true,
    },
  ],
})
export class UiInput extends BaseControlValueAccessor<string> {
  readonly type = input<string>('text');
  readonly isFloat = input<boolean>(false);
  readonly large = input<boolean>(false);
  /** Virtual keyboard hint (e.g. numeric, decimal, tel); unset keeps the browser default. */
  readonly inputMode = input<string | null>(null);
  /** Optional autocomplete token (e.g. current-password, new-password). */
  readonly autocomplete = input<string | null>(null);

  handleInput(event: Event) {
    const input = event.target as HTMLInputElement;
    if (this.isFloat() && input.validity.badInput) return;
    this.value = input.value;
    this.onChange(this.value);
  }
}
