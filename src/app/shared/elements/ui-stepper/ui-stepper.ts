import { Component, ElementRef, computed, inject, input, output } from '@angular/core';
import { UiStepItem } from '../ui-step-item/ui-step-item';
import { StepItem, StepperLabelPosition, StepperOrientation, StepperSize, StepState } from './stepper.types';

/**
 * Step indicator for multi-step forms. It only renders state: the parent owns the form, sets
 * `completed` / `hasError` from real validation, and changes `activeKey` on `stepChange`,
 * `app-ui-step-navigation` events or its own logic.
 */
@Component({
  selector: 'app-ui-stepper',
  imports: [UiStepItem],
  templateUrl: './ui-stepper.html',
  host: { class: 'block min-w-0' },
})
export class UiStepper {
  readonly steps = input.required<StepItem[]>();
  readonly activeKey = input<string>('');
  readonly orientation = input<StepperOrientation>('horizontal');
  readonly size = input<StepperSize>('normal');
  /** `above`: label centered over its indicator with connectors on the indicator row (horizontal only). */
  readonly labelPosition = input<StepperLabelPosition>('beside');
  /** Minimal footprint: horizontal steps show only their indicators. */
  readonly compact = input(false);
  /** Only allow jumping to a step when every earlier (enabled) step is completed. Going back is always allowed. */
  readonly linear = input(false);
  /** Final state: every enabled step without errors is drawn as completed. */
  readonly finished = input(false);
  readonly ariaLabel = input('Progreso del formulario');
  readonly stepChange = output<string>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  protected readonly activeIndex = computed(() =>
    Math.max(
      0,
      this.steps().findIndex((s) => s.key === this.activeKey()),
    ),
  );

  protected readonly view = computed(() => {
    const steps = this.steps();
    const active = this.activeIndex();
    const finished = this.finished();
    let blocked = false;
    return steps.map((step, i) => {
      const state: StepState = step.disabled
        ? 'disabled'
        : step.hasError
          ? 'error'
          : finished || (step.completed && i !== active)
            ? 'completed'
            : i === active
              ? 'active'
              : 'pending';
      const clickable = !blocked || i <= active;
      if (this.linear() && !step.disabled && !step.completed && i >= active) blocked = true;
      return {
        step,
        state,
        clickable: !step.disabled && !step.locked && (!this.linear() || clickable),
        connectorDone: !!step.completed || finished,
        connectorBeforeDone: i > 0 && (!!steps[i - 1].completed || finished),
      };
    });
  });

  protected onSelect(key: string): void {
    if (key !== this.activeKey()) this.stepChange.emit(key);
  }

  /** Arrow keys / Home / End move focus between enabled steps; Enter or Space activates (native button). */
  protected onKeydown(event: KeyboardEvent): void {
    const buttons = Array.from(
      this.host.nativeElement.querySelectorAll<HTMLButtonElement>('button[data-step]'),
    ).filter((b) => !b.disabled);
    const current = buttons.indexOf(document.activeElement as HTMLButtonElement);
    if (current < 0) return;
    const next = {
      ArrowRight: current + 1,
      ArrowDown: current + 1,
      ArrowLeft: current - 1,
      ArrowUp: current - 1,
      Home: 0,
      End: buttons.length - 1,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    buttons[Math.min(Math.max(next, 0), buttons.length - 1)].focus();
  }
}
