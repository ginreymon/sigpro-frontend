import { Component, computed, input, output } from '@angular/core';
import { UiStepper } from '../../../../elements/ui-stepper/ui-stepper';
import { StepItem } from '../../../../elements/ui-stepper/stepper.types';

export type ManualStageKey = 'reference' | 'quantities' | 'additionaltimes' | 'summary' | 'confirm';

const STAGES: { key: ManualStageKey; label: string; shortLabel: string }[] = [
  { key: 'reference', label: 'Referencia', shortLabel: 'Referencia' },
  { key: 'quantities', label: 'Cantidades', shortLabel: 'Cantidades' },
  { key: 'additionaltimes', label: 'Tiempos adicionales', shortLabel: 'Tiempos' },
  { key: 'summary', label: 'Resumen', shortLabel: 'Resumen' },
  { key: 'confirm', label: 'Confirmación', shortLabel: 'Confirmar' },
];

/**
 * The five stages of the manual stamping registration, shown identically in the wizard (1-3),
 * the pending records bar (4) and the confirmation modal (5). Presentational: the parent owns
 * the state and decides which stages the user may jump to (`unlocked`).
 */
@Component({
  selector: 'app-manual-stages',
  imports: [UiStepper],
  template: `
    <app-ui-stepper
      [steps]="steps()"
      [activeKey]="activeKey()"
      [size]="'small'"
      [labelPosition]="'above'"
      [ariaLabel]="'Etapas del registro manual'"
      (stepChange)="stepChange.emit($event)" />
  `,
  host: { class: 'block min-w-0' },
})
export class ManualStages {
  readonly activeKey = input.required<ManualStageKey>();
  /** Wizard steps (reference/quantities/additionaltimes) with their real state; empty once the wizard is done. */
  readonly wizardSteps = input<StepItem[]>([]);
  /** Valid pending records exist: only then is the summary stage completed. */
  readonly hasPending = input(false);
  /** Stages the user may jump to; every other stage is display-only. */
  readonly unlocked = input<ManualStageKey[]>([]);
  readonly stepChange = output<string>();

  protected readonly steps = computed<StepItem[]>(() => {
    const wizard = this.wizardSteps();
    const unlocked = this.unlocked();
    return STAGES.map(({ key, label, shortLabel }) => {
      const fromWizard = wizard.find((s) => s.key === key);
      const base: StepItem =
        key === 'summary'
          ? { key, label, shortLabel, completed: this.hasPending() }
          : key === 'confirm'
            ? { key, label, shortLabel }
            : fromWizard ?? { key, label, shortLabel, completed: true };
      return { ...base, label, shortLabel, locked: !unlocked.includes(key) };
    });
  });

}
