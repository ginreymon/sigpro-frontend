import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { UiStepper } from './ui-stepper';
import { UiStepContent } from '../ui-step-content/ui-step-content';
import { UiStepNavigation } from '../ui-step-navigation/ui-step-navigation';
import { StepItem, StepperOrientation, StepperSize } from './stepper.types';

/** Dev-only showcase of the stepper family (route `/dev/stepper`). */
@Component({
  selector: 'app-ui-stepper-demo',
  imports: [ReactiveFormsModule, UiStepper, UiStepContent, UiStepNavigation],
  templateUrl: './ui-stepper-demo.html',
})
export class UiStepperDemo {
  private readonly fb = inject(FormBuilder);

  protected readonly orientation = signal<StepperOrientation>('horizontal');
  protected readonly size = signal<StepperSize>('normal');
  protected readonly compact = signal(false);
  protected readonly linear = signal(true);

  /** Static gallery: one of each state. */
  protected readonly gallery: StepItem[] = [
    { key: 'a', label: 'Completado', completed: true },
    { key: 'b', label: 'Activo' },
    { key: 'c', label: 'Con errores', hasError: true },
    { key: 'd', label: 'Pendiente' },
    { key: 'e', label: 'Deshabilitado', disabled: true },
  ];

  // Realistic form: fields per step, completion driven by validity.
  protected readonly form = this.fb.group({
    general: this.fb.group({
      code: ['', [Validators.required, Validators.minLength(3)]],
      name: ['', Validators.required],
    }),
    config: this.fb.group({
      machine: ['', Validators.required],
      quantity: [null as number | null, [Validators.required, Validators.min(1)]],
    }),
    details: this.fb.group({ notes: [''] }),
  });

  private readonly groups = ['general', 'config', 'details', null] as const;
  protected readonly activeKey = signal('general');
  protected readonly completed = signal<Record<string, boolean>>({});
  protected readonly errors = signal<Record<string, boolean>>({});
  protected readonly done = signal(false);

  protected readonly stepDefs = [
    { key: 'general', label: 'Información general', description: 'Código y nombre' },
    { key: 'config', label: 'Configuración', description: 'Máquina y cantidad' },
    { key: 'details', label: 'Detalles', description: 'Notas opcionales' },
    { key: 'review', label: 'Revisión', description: 'Confirmar datos' },
  ];

  protected readonly steps = computed<StepItem[]>(() =>
    this.stepDefs.map((s) => ({
      ...s,
      completed: this.completed()[s.key],
      hasError: this.errors()[s.key],
    })),
  );
  protected readonly index = computed(() => this.stepDefs.findIndex((s) => s.key === this.activeKey()));


  /** Validates the step being left; marks it completed or with errors from real form state. */
  private validate(key: string): boolean {
    const group = this.groups[this.stepDefs.findIndex((s) => s.key === key)];
    const valid = group ? this.form.controls[group].valid : this.form.valid;
    if (group && !valid) this.form.controls[group].markAllAsTouched();
    this.completed.update((c) => ({ ...c, [key]: valid }));
    this.errors.update((e) => ({ ...e, [key]: !valid }));
    return valid;
  }

  protected go(key: string): void {
    // Leaving a step already visited re-evaluates it; going forward is gated by `linear` in the stepper.
    if (this.completed()[this.activeKey()] !== undefined || this.errors()[this.activeKey()]) {
      this.validate(this.activeKey());
    }
    this.activeKey.set(key);
  }

  protected next(): void {
    if (this.validate(this.activeKey())) this.activeKey.set(this.stepDefs[this.index() + 1].key);
  }

  protected previous(): void {
    this.activeKey.set(this.stepDefs[this.index() - 1].key);
  }

  protected finish(): void {
    if (this.validate('review') && this.stepDefs.slice(0, 3).every((s) => this.validate(s.key))) {
      this.done.set(true);
    }
  }

  protected invalid(path: string): boolean {
    const c = this.form.get(path);
    return !!c && c.invalid && c.touched;
  }
}
