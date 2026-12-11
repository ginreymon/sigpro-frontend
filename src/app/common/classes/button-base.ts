import { Directive, EventEmitter, Input, Output } from '@angular/core';

export type ButtonBaseType ='hover' | 'cancel' | 'accept' | 'action' | 'black' | 'label' | 'warning' | 'danger';

@Directive()
export abstract class ButtonBase {
  @Input() intent: ButtonBaseType = 'accept';
  @Input() disabled: boolean = false;
  // Keeps the button look unchanged on mouse over; the button stays clickable.
  @Input() noHover: boolean = false;
  @Input() classNames: string = '';
  @Input() type: string = 'button';
  @Input() formId: string | null = null;
  /** Accessible name; required for icon-only buttons (no visible text). */
  @Input() ariaLabel: string | null = null;
  /** Tooltip text; falls back to `ariaLabel` when unset. */
  @Input() title: string | null = null;
  /** Shows a spinner, announces busy state and blocks clicks while an action runs. */
  @Input() loading: boolean = false;
  /** Toggle state for on/off buttons; null leaves aria-pressed unset. */
  @Input() pressed: boolean | null = null;

  @Output() onClick = new EventEmitter<void>();

  constructor() {}

  private _intents: Record<string, string> = {
    hover: 'border-0 text-gray-600 hover:bg-gray-100',
    cancel: 'border-gray-300 text-gray-600 hover:bg-gray-100',
    accept: 'border-brand hover:border-brand-hover text-white bg-brand hover:bg-brand-hover',
    action: 'border-gray-300 text-gray-700 bg-gray-200 hover:bg-gray-300',
    label: 'border-brand-200 hover:border-brand-300 hover:bg-brand-200 hover:text-brand-900 text-brand-700 bg-brand-100',
    black: 'border-black hover:border-gray-700 text-white bg-black hover:bg-gray-700',
    warning: 'border-amber-300 text-warning bg-warning-soft hover:bg-amber-200',
    danger: 'border-red-300 text-danger bg-danger-soft hover:bg-red-200',
  };

  get intents(): Record<string, string> {
    const result: Record<string, string> = {};

    if (!this.disabled && !this.noHover) return this._intents;

    for (const key in this._intents) {
      result[key] = this._intents[key].replace(/\bhover:[^\s]+/g, '').trim();
    }

    return result;
  }

  clickHandler() {
    if (this.disabled || this.loading) return;
    this.onClick.emit();
  }
}
