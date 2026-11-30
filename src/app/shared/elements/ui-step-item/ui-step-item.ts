import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, input, output } from '@angular/core';
import { UiIcon } from '../ui-icon/ui-icon';
import { StepItem, StepperLabelPosition, StepperOrientation, StepperSize, StepState } from '../ui-stepper/stepper.types';

/** Single step indicator: circle, label and the connector to the next step. Used by `app-ui-stepper`. */
@Component({
  selector: 'app-ui-step-item',
  imports: [UiIcon, NgTemplateOutlet],
  templateUrl: './ui-step-item.html',
  host: { role: 'listitem', '[class]': 'hostClass()' },
})
export class UiStepItem {
  readonly step = input.required<StepItem>();
  readonly index = input.required<number>();
  readonly total = input.required<number>();
  readonly state = input.required<StepState>();
  readonly size = input<StepperSize>('normal');
  readonly orientation = input<StepperOrientation>('horizontal');
  /** Hide the label (compact stepper). The active step always keeps its label on small screens. */
  readonly compact = input(false);
  /** The connector after this step is drawn in the brand color. */
  readonly connectorDone = input(false);
  readonly labelPosition = input<StepperLabelPosition>('beside');
  /** The connector before this step (`above` layout) is drawn in the brand color. */
  readonly connectorBeforeDone = input(false);
  readonly clickable = input(true);
  readonly select = output<string>();

  protected readonly isLast = computed(() => this.index() === this.total() - 1);
  protected readonly vertical = computed(() => this.orientation() === 'vertical');
  protected readonly above = computed(() => this.labelPosition() === 'above' && !this.vertical());
  protected readonly small = computed(() => this.size() === 'small');

  protected readonly hostClass = computed(() =>
    this.vertical() ? 'flex gap-3' : this.above() ? 'flex flex-col min-w-0 flex-1' : 'flex items-center min-w-0 ' + (this.isLast() ? '' : 'flex-1'),
  );

  protected readonly circleClass = computed(() => {
    const size = this.small() ? 'size-6 text-xs' : 'size-8 text-sm';
    const base = `${size} shrink-0 inline-flex items-center justify-center rounded-full border font-semibold transition-colors duration-200 `;
    switch (this.state()) {
      case 'active':
        return base + 'bg-brand border-brand text-white ring-4 ring-brand-100';
      case 'completed':
        return base + 'bg-brand border-brand text-white';
      case 'error':
        return base + 'bg-red-50 border-red-500 text-red-600 ring-4 ring-red-100';
      case 'disabled':
        return base + 'bg-gray-100 border-gray-200 text-gray-300';
      default:
        return base + 'bg-white border-slate-300 text-slate-500';
    }
  });

  protected readonly labelClass = computed(() => {
    const size = this.small() ? 'text-xs' : 'text-sm';
    const color = {
      active: 'text-gray-900 font-semibold',
      completed: 'text-gray-700 font-medium',
      error: 'text-red-600 font-medium',
      disabled: 'text-gray-300 font-medium',
      pending: 'text-slate-500 font-medium',
    }[this.state()];
    // Horizontal: labels collapse on phones except for the active step; compact hides them everywhere.
    const hide = this.vertical()
      ? ''
      : this.compact()
        ? 'hidden '
        : this.state() === 'active'
          ? ''
          : 'max-sm:hidden ';
    return `${size} ${color} ${hide}whitespace-nowrap transition-colors duration-200`;
  });

  // `above` layout: label sits over the indicator, wraps instead of truncating, fixed two-line height so indicators align.
  protected readonly labelAboveClass = computed(() => {
    const color = {
      active: 'text-gray-900 font-semibold',
      completed: 'text-gray-700 font-medium',
      error: 'text-red-600 font-medium',
      disabled: 'text-gray-300 font-medium',
      pending: 'text-slate-500 font-medium',
    }[this.state()];
    const cursor = this.state() !== 'disabled' && this.clickable() ? 'cursor-pointer' : '';
    return `${color} ${cursor} flex min-h-8 w-full items-end justify-center px-0.5 text-center text-[0.6875rem] leading-tight sm:text-xs transition-colors duration-200`;
  });

  protected readonly halfConnectorClass = computed(
    () => 'h-0.5 flex-1 rounded-full transition-colors duration-300 ',
  );

  protected readonly buttonClass = computed(
    () =>
      'flex items-center gap-2 text-left rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-200 ' +
      (this.state() === 'disabled'
        ? 'cursor-not-allowed'
        : this.clickable()
          ? 'cursor-pointer'
          : 'cursor-default'),
  );

  protected readonly connectorClass = computed(() => {
    const color = this.connectorDone() ? 'bg-brand' : 'bg-slate-200';
    const base = `${color} rounded-full transition-colors duration-300 `;
    return this.vertical()
      ? base + 'w-0.5 flex-1 min-h-6 mx-auto my-1'
      : base + 'h-0.5 flex-1 mx-2 sm:mx-3 min-w-4';
  });

  protected readonly ariaLabel = computed(() => {
    const labels: Record<StepState, string> = {
      active: 'paso actual',
      completed: 'completado',
      pending: 'pendiente',
      error: 'con errores',
      disabled: 'deshabilitado',
    };
    return `Paso ${this.index() + 1} de ${this.total()}: ${this.step().label}, ${labels[this.state()]}`;
  });

  protected onClick(): void {
    if (this.state() !== 'disabled' && this.clickable()) this.select.emit(this.step().key);
  }
}
