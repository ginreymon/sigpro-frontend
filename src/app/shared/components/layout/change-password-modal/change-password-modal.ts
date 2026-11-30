import { Component, ElementRef, EventEmitter, Input, Output, inject, signal } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { finalize } from 'rxjs';
import { AuthService } from '../../../../services/auth/auth-service';
import { DialogService } from '../../../../services/common/dialog-service';
import { apiErrorCode, apiErrorDetail, apiFieldErrors } from '../../../../common/functions/api-error';
import { ModalLayout } from '../modal-layout/modal-layout';
import { UiFormField } from '../../../elements/ui-form-field/ui-form-field';
import { UiInput } from '../../../elements/ui-input/ui-input';
import { UiTogglePasswordBtn } from '../../../elements/ui-toggle-password-btn/ui-toggle-password-btn';
import { UiErrorMessage } from '../../../elements/ui-error-message/ui-error-message';
import { UiValidationIcon } from '../../../elements/ui-validation-icon/ui-validation-icon';

type PasswordField = 'oldPassword' | 'newPassword' | 'confirmPassword';

// DOM ids of the fields, in tab order (used to focus the first invalid one).
const FIELD_IDS: Record<PasswordField, string> = {
  oldPassword: 'changePwOld',
  newPassword: 'changePwNew',
  confirmPassword: 'changePwConfirm',
};

/** Cross-field rules: the new password must differ from the current one and match its confirmation. */
function passwordRules(group: AbstractControl): ValidationErrors | null {
  const { oldPassword, newPassword, confirmPassword } = group.value;
  const errors: ValidationErrors = {};
  if (newPassword && oldPassword && newPassword === oldPassword) errors['samePassword'] = true;
  if (confirmPassword && newPassword !== confirmPassword) errors['mismatch'] = true;
  return Object.keys(errors).length ? errors : null;
}

@Component({
  selector: 'app-change-password-modal',
  imports: [ReactiveFormsModule, ModalLayout, UiFormField, UiInput, UiTogglePasswordBtn, UiErrorMessage, UiValidationIcon],
  templateUrl: './change-password-modal.html',
})
export class ChangePasswordModal {
  private fb = inject(FormBuilder);
  private authService = inject(AuthService);
  private dialogService = inject(DialogService);
  private host = inject<ElementRef<HTMLElement>>(ElementRef);

  /** Visibility is driven by the parent (header). */
  @Input() visible = false;
  /** Emitted when the modal closes, by cancel or after a successful change. */
  @Output() closed = new EventEmitter<void>();

  readonly ids = FIELD_IDS;
  isLoading = signal(false);
  errorMessage = signal('');
  // Every field is masked by default; each one has its own toggle.
  showPassword = signal<Record<PasswordField, boolean>>({
    oldPassword: false,
    newPassword: false,
    confirmPassword: false,
  });

  form = this.fb.nonNullable.group(
    {
      oldPassword: ['', [Validators.required]],
      newPassword: ['', [Validators.required, Validators.minLength(8)]],
      confirmPassword: ['', [Validators.required]],
    },
    { validators: passwordRules },
  );

  get oldPassword() {
    return this.form.controls.oldPassword;
  }
  get newPassword() {
    return this.form.controls.newPassword;
  }
  get confirmPassword() {
    return this.form.controls.confirmPassword;
  }
  /** True when the confirmation is filled in and equals the new password (drives the check/x icon). */
  get passwordsMatch() {
    return !!this.confirmPassword.value && this.confirmPassword.value === this.newPassword.value;
  }

  setShow(field: PasswordField, value: boolean) {
    this.showPassword.update((current) => ({ ...current, [field]: value }));
  }

  submit() {
    if (this.isLoading()) return;

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.focusFirstInvalid();
      return;
    }

    this.isLoading.set(true);
    this.errorMessage.set('');

    this.authService
      .changePassword({
        old_password: this.oldPassword.value,
        new_password: this.newPassword.value,
      })
      .pipe(finalize(() => this.isLoading.set(false)))
      .subscribe({
        next: () => {
          this.dialogService.openToast(
            'Contraseña actualizada',
            'Tu contraseña se cambió correctamente.',
            'check',
          );
          this.close();
        },
        error: (err) => this.handleError(err),
      });
  }

  /** Clears sensitive values and tells the parent to hide the modal. */
  close() {
    this.form.reset();
    this.errorMessage.set('');
    this.showPassword.set({ oldPassword: false, newPassword: false, confirmPassword: false });
    this.closed.emit();
  }

  private handleError(err: unknown) {
    const code = apiErrorCode(err);

    if (code === 'wrong_password') {
      this.setServerError('oldPassword', apiErrorDetail(err, 'La contraseña actual es incorrecta'));
      return;
    }

    if (code === 'same_password') {
      this.setServerError(
        'newPassword',
        apiErrorDetail(err, 'La nueva contraseña debe ser distinta a la actual'),
      );
      return;
    }

    const newPasswordErrors = apiFieldErrors(err)['new_password'];
    if (newPasswordErrors?.length) {
      this.setServerError('newPassword', newPasswordErrors[0]);
      return;
    }

    this.errorMessage.set(
      apiErrorDetail(err, 'No fue posible cambiar la contraseña. Intenta de nuevo.'),
    );
  }

  private setServerError(field: PasswordField, message: string) {
    const control = this.form.controls[field];
    control.setErrors({ serverError: message });
    control.markAsTouched();
    this.focusField(field);
  }

  private focusFirstInvalid() {
    const first = (Object.keys(FIELD_IDS) as PasswordField[]).find((f) => this.form.controls[f].invalid);
    // Only a cross-field error is left: point at the field that shows its message.
    const target = first ?? (this.form.errors?.['samePassword'] ? 'newPassword' : 'confirmPassword');
    this.focusField(target);
  }

  private focusField(field: PasswordField) {
    this.host.nativeElement.querySelector<HTMLInputElement>(`#${FIELD_IDS[field]}`)?.focus();
  }
}
