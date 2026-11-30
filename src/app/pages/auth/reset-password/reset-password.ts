import { Component, OnInit, signal } from '@angular/core';
import { AbstractControl, FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthLayout } from '../../../layouts/auth-layout/auth-layout';
import { BaseAuthComponent } from '../../../common/classes/base-auth-component';
import { AuthService } from '../../../services/auth/auth-service';
import { LoaderService } from '../../../services/common/loader-service';
import { UiFormActionBtn } from '../../../shared/elements/ui-form-action-btn/ui-form-action-btn';
import { UiTogglePasswordBtn } from '../../../shared/elements/ui-toggle-password-btn/ui-toggle-password-btn';
import { UiValidationIcon } from '../../../shared/elements/ui-validation-icon/ui-validation-icon';
import { UiIcon } from '../../../shared/elements/ui-icon/ui-icon';
import { UiErrorMessage } from '../../../shared/elements/ui-error-message/ui-error-message';
import { UiFormField } from '../../../shared/elements/ui-form-field/ui-form-field';
import { UiInput } from '../../../shared/elements/ui-input/ui-input';

/** Sets a new password from the emailed link (/reset-password?token=...). Never logs the user in. */
@Component({
  selector: 'app-reset-password',
  imports: [
    AuthLayout,
    RouterLink,
    ReactiveFormsModule,
    UiFormActionBtn,
    UiTogglePasswordBtn,
    UiValidationIcon,
    UiIcon,
    UiErrorMessage,
    UiFormField,
    UiInput,
  ],
  templateUrl: './reset-password.html',
})
export class ResetPassword extends BaseAuthComponent implements OnInit {
  form: FormGroup;
  token = '';
  passwordChanged = signal(false);
  // Without a token in the URL there is nothing to submit: show the dead-link state directly.
  linkInvalid = signal(false);

  constructor(
    private fb: FormBuilder,
    private auth: AuthService,
    private route: ActivatedRoute,
    private router: Router,
    private loaderService: LoaderService,
  ) {
    super();
    this.form = this.fb.group({
      password: ['', [Validators.required, Validators.minLength(8)]],
      confirmPassword: ['', [Validators.required]],
    });
  }

  ngOnInit() {
    this.token = this.route.snapshot.queryParamMap.get('token') ?? '';
    if (!this.token) this.linkInvalid.set(true);
  }

  get password(): AbstractControl | null {
    return this.form.get('password');
  }

  get confirmPassword(): AbstractControl | null {
    return this.form.get('confirmPassword');
  }

  get passwordsMatch(): boolean {
    return !!this.password?.value && this.password.value === this.confirmPassword?.value;
  }

  submit() {
    if (this.isLoading() || !this.token) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    if (!this.passwordsMatch) return;

    this.errorMessage.set(null);
    this.isLoading.set(true);
    this.loaderService.showLoader();

    this.auth
      .passwordResetEmailConfirm({
        token: this.token,
        new_password: this.password!.value,
        confirm_password: this.confirmPassword!.value,
      })
      .pipe(finalize(() => { this.isLoading.set(false); this.loaderService.hideLoader(); }))
      .subscribe({
        next: () => this.passwordChanged.set(true),
        error: (err) => {
          const body = err?.error;
          if (body?.code === 'invalid_token') {
            this.linkInvalid.set(true);
          } else if (body?.code === 'too_many_attempts') {
            this.errorMessage.set('Demasiados intentos. Intente más tarde.');
          } else {
            // Password policy errors (the token is still valid, so the user can retry).
            const fieldError = body?.errors?.new_password?.[0] ?? body?.errors?.confirm_password?.[0];
            this.errorMessage.set(fieldError ?? 'No fue posible restablecer la contraseña.');
          }
        },
      });
  }

  toForgotPassword() {
    this.router.navigateByUrl('/forgot-password');
  }

  toLogin() {
    this.router.navigateByUrl('/login');
  }
}
