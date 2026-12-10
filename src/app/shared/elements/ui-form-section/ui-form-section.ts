import { Component, Input, input } from '@angular/core';

/** Groups related form fields inside a modal: title, optional hint and a responsive column grid. */
@Component({
  selector: 'app-ui-form-section',
  imports: [],
  templateUrl: './ui-form-section.html',
  styleUrl: './ui-form-section.css',
})
export class UiFormSection {
  @Input() title: string | null = null;
  @Input() description: string | null = null;
  /** Columns from the `sm` breakpoint up; always one column on phones. */
  readonly cols = input<1 | 2 | 3>(1);

  protected get gridClass(): string {
    const cols = this.cols();
    return cols === 3 ? 'sm:grid-cols-3' : cols === 2 ? 'sm:grid-cols-2' : '';
  }
}
