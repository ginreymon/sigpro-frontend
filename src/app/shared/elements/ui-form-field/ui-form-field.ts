import { Component, Input, Optional, input } from '@angular/core';
import { ControlContainer, FormControl, Validators } from '@angular/forms';
import { UiErrorMessage } from '../ui-error-message/ui-error-message';
import { FormFieldConfig } from '../../../common/interfaces/form-field-config';

@Component({
  selector: 'app-ui-form-field',
  imports: [UiErrorMessage],
  templateUrl: './ui-form-field.html',
  styleUrl: './ui-form-field.css',
})
export class UiFormField {
  /**
   * vertical: label above the control.
   * horizontal: control first, label after (toggles/checkboxes).
   * inline: label on the left, control on the right; errors render below the row.
   */
  readonly layout = input<'vertical' | 'horizontal' | 'inline'>('vertical');
  /** DOM id of the projected control; the label `for` falls back to controlName. */
  readonly inputId = input<string | null>(null);
  readonly controls = input<Partial<FormFieldConfig>[]>([]);
  readonly groupLabel = input<string | null>(null);
  readonly hideLabel = input(false);
  readonly labelDetail = input<string | null | undefined>(null);

  @Input() set label(value: string) {
    this.updateFirstControl({ label: value });
  }

  @Input() set controlName(value: string) {
    this.updateFirstControl({ controlName: value });
  }

  constructor(@Optional() private controlContainer: ControlContainer) {}

  get label() {
    const field = this.controls().find((c) => {
      return c.controlName == this.controlName;
    });
    return field?.label!;
  }

  get controlName() {
    if (this.controls().length > 0) {
      const invalidControls = this.controls().filter((c) => {
        const control = this.controlContainer?.control?.get(c.controlName!);
        return control?.touched && control?.invalid;
      });

      if (invalidControls.length > 0) return invalidControls[0].controlName!;
    }
    return this.controls()[0].controlName!;
  }

  /** Id of the rendered error message; controls point to it with aria-describedby. */
  get errorId(): string {
    return `${this.inputId() ?? this.controlName}-error`;
  }

  get control(): FormControl | null {
    return this.controlContainer?.control?.get(this.controlName) as FormControl;
  }

  /** True when the bound control has the `required` validator; drives the label asterisk. */
  get isRequired(): boolean {
    return !!this.control?.hasValidator(Validators.required);
  }

  get labelControl(): string {
    return [this.groupLabel() ?? this.label, this.labelDetail()]
      .filter(Boolean)
      .join(' ');
  }

  private updateFirstControl(value: Partial<FormFieldConfig>) {
    const controls = this.controls();
    if (controls.length === 0) {
      controls.push(value);
      return;
    }

    controls[0] = {
      ...controls[0],
      ...value,
    };
  }
}
