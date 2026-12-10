import { DecimalPipe } from '@angular/common';
import { Component, computed, effect, EventEmitter, inject, Output } from '@angular/core';
import { AbstractControl, FormBuilder, FormGroup, ReactiveFormsModule, ValidatorFn, ValidationErrors, Validators } from '@angular/forms';
import { BoxLayout } from '../../../layout/box-layout/box-layout';
import { UiButton } from '../../../../elements/ui-button/ui-button';
import { UiFormField } from '../../../../elements/ui-form-field/ui-form-field';
import { UiLargeInput } from '../../../../elements/ui-large-input/ui-large-input';
import { UiErrorMessage } from '../../../../elements/ui-error-message/ui-error-message';
import { UiSuccessMessage } from '../../../../elements/ui-success-message/ui-success-message';
import { ProgressBar } from '../../../widgets/progress-bar/progress-bar';
import { AuditQuantityModalService } from '../../../../../services/common/audit-quantity-modal-service';
import { getQuantityUnit } from '../../../../../common/functions/processes-machine-type';

export interface AuditedColorQuantity {
  color: string;
  quantity: number;
  orderedQty: number;
  skuRowIds: number[];
  // CALANDRA only: whole meters typed by the auditor. Omitted for other orders.
  meters?: number | null;
}

const PACKAGE_SIZE = 80;
const QUANTITY_CONTROL = 'quantity';
const METERS_CONTROL = 'meters';
// CALANDRA: allowed deviation of the actual factor (meters / kg) from fabricShrinkage.
const FACTOR_TOLERANCE = 0.2;
// Absorbs floating-point noise at the inclusive bounds.
const EPSILON = 1e-9;

export interface MeterRange {
  min: number;
  max: number;
}

// CALANDRA: allowed meters = kg × (factor ± FACTOR_TOLERANCE); null when the kg or the factor are not usable.
export function calculateMeterRange(kg: number, shrinkage: number | string | null | undefined): MeterRange | null {
  const factor = Number(shrinkage);
  if (!(factor > 0) || !(kg > 0)) return null;
  return { min: kg * (factor - FACTOR_TOLERANCE), max: kg * (factor + FACTOR_TOLERANCE) };
}

// Inclusive range check on the entered integer meters; no-op while there is no range or no value.
export function metersRangeValidator(getRange: () => MeterRange | null): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const range = getRange();
    const value = control.value;
    if (!range || value === null || value === undefined || value === '') return null;
    const meters = Number(value);
    return meters >= range.min - EPSILON && meters <= range.max + EPSILON ? null : { outOfRange: true };
  };
}

@Component({
  selector: 'app-audit-quantity-modal',
  standalone: true,
  imports: [BoxLayout, UiButton, UiFormField, UiLargeInput, ReactiveFormsModule, UiErrorMessage, UiSuccessMessage, ProgressBar, DecimalPipe],
  templateUrl: './audit-quantity-modal.html',
})
export class AuditQuantityModal {
  private aqms = inject(AuditQuantityModalService);
  private fb = inject(FormBuilder);

  @Output() onSave = new EventEmitter<AuditedColorQuantity>();

  protected readonly quantityControlName = QUANTITY_CONTROL;
  protected readonly metersControlName = METERS_CONTROL;

  protected visible = this.aqms.visible;
  protected productionOrder = this.aqms.productionOrder;
  protected isEditMode = computed(() => this.aqms.existingQuantity() !== null);
  // Processes orders (CALANDRA) are audited in kg; the package split only applies to units.
  protected isKg = computed(() => getQuantityUnit(this.productionOrder()) === 'kg');

  // CALANDRA only: allowed meters = kg × (fabricShrinkage ± FACTOR_TOLERANCE), i.e. |meters / kg − shrinkage| ≤ tolerance.
  // Null when not applicable.
  protected meterRange = computed<MeterRange | null>(() => {
    if (!this.isKg()) return null;
    return calculateMeterRange(this.colorData()?.total ?? 0, this.productionOrder()?.fabricShrinkage);
  });

  // The single color being audited — never the full order color set.
  protected colorData = computed(() => {
    const order = this.productionOrder();
    const color = this.aqms.color();
    if (!order || !color) return null;
    const match = order.colorRows.find((c) => c.color === color);
    if (!match) return null;
    return {
      color: match.color,
      total: Number(match.totals?.orderedQty) || 0,
      skuRowIds: match.skus.map((s) => s.skuRowId),
    };
  });

  protected quantityForm: FormGroup = this.fb.group({
    [QUANTITY_CONTROL]: [null, [Validators.required, Validators.min(0), this.integerValidator]],
    // Meters: only required (and shown) for CALANDRA; see the effect below.
    [METERS_CONTROL]: [null, [Validators.min(0), this.twoDecimalsValidator]],
  });

  constructor() {
    // Prefills with the color's already-saved audited_quantity when editing
    // one that was audited before — existingQuantity is null when there's
    // nothing saved yet (fresh entry), matching isEditMode().
    effect(() => {
      if (this.aqms.visible()) {
        const metersControl = this.quantityForm.get(METERS_CONTROL)!;
        const quantityControl = this.quantityForm.get(QUANTITY_CONTROL)!;
        // CALANDRA: only whole meters are typed; kg is not an input (it is sent as the color's ordered kg).
        // Other orders: kg/units required, meters unused.
        if (this.isKg()) {
          quantityControl.clearValidators();
          metersControl.setValidators([Validators.required, Validators.min(1), this.integerValidator, metersRangeValidator(() => this.meterRange())]);
        } else {
          quantityControl.setValidators([Validators.required, Validators.min(0), this.integerValidator]);
          metersControl.setValidators([Validators.min(0), this.twoDecimalsValidator]);
        }
        this.quantityForm.reset({
          [QUANTITY_CONTROL]: this.isKg() ? (this.colorData()?.total ?? 0) : this.aqms.existingQuantity(),
          [METERS_CONTROL]: this.aqms.existingMeters(),
        });
      }
    });
  }

  enteredQty(): number {
    return Number(this.quantityForm.get(QUANTITY_CONTROL)?.value) || 0;
  }

  packages(): number {
    return Math.floor(this.enteredQty() / PACKAGE_SIZE);
  }

  remainder(): number {
    return this.enteredQty() % PACKAGE_SIZE;
  }

  matches(): boolean {
    return this.enteredQty() === (this.colorData()?.total ?? 0);
  }

  missing(): number {
    return (this.colorData()?.total ?? 0) - this.enteredQty();
  }

  private integerValidator(control: AbstractControl): ValidationErrors | null {
    const value = control.value;
    if (value === null || value === undefined || value === '') return null;
    return Number.isInteger(Number(value)) ? null : { notInteger: true };
  }

  // Meters are stored with 2 decimals (DECIMAL(12,2)).
  private twoDecimalsValidator(control: AbstractControl): ValidationErrors | null {
    const value = control.value;
    if (value === null || value === undefined || value === '') return null;
    return /^\d+(\.\d{1,2})?$/.test(String(value)) ? null : { tooManyDecimals: true };
  }

  cancel(): void {
    this.aqms.close();
  }

  save(): void {
    if (this.quantityForm.invalid) return;
    const data = this.colorData();
    if (!data) return;
    this.onSave.emit({
      color: data.color,
      // CALANDRA keeps kg = ordered kg so matches/approval logic is unchanged.
      quantity: this.isKg() ? data.total : Number(this.quantityForm.value[QUANTITY_CONTROL]),
      orderedQty: data.total,
      skuRowIds: data.skuRowIds,
      ...(this.isKg() ? { meters: Number(this.quantityForm.value[METERS_CONTROL]) } : {}),
    });
    // The parent closes the modal once the save succeeds, so a failed save keeps the typed quantity.
  }
}
