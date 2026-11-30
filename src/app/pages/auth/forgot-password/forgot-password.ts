import { Component, signal } from '@angular/core';
import { AuthLayout } from '../../../layouts/auth-layout/auth-layout';
import { Router, RouterLink } from '@angular/router';
import { UiFormActionBtn } from '../../../shared/elements/ui-form-action-btn/ui-form-action-btn';
import { BaseAuthComponent } from '../../../common/classes/base-auth-component';
import { FormGroup, Validators, FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { AuthService } from '../../../services/auth/auth-service';
import { finalize } from 'rxjs';
import { ResetPasswordService } from '../../../services/auth/reset-password-service';
import { ResetPwRequest } from '../../../models/auth/reset-pw-request';
import { LoaderService } from '../../../services/common/loader-service';
import { UiErrorMessage } from '../../../shared/elements/ui-error-message/ui-error-message';
import { UiFormField } from '../../../shared/elements/ui-form-field/ui-form-field';
import { UiInput } from '../../../shared/elements/ui-input/ui-input';
import { UiIcon } from '../../../shared/elements/ui-icon/ui-icon';

@Component({
  selector: 'app-forgot-password',
  imports: [AuthLayout, RouterLink, UiFormActionBtn, ReactiveFormsModule, UiErrorMessage, UiFormField, UiInput, UiIcon],
  templateUrl: './forgot-password.html',
  styleUrl: './forgot-password.css',
})
export class ForgotPassword extends BaseAuthComponent {
  requestForm: FormGroup;
  // Users with an email recover through an emailed link; the rest keep username + document.
  mode = signal<'email' | 'username'>('email');
  emailSent = signal(false);
  emailForm: FormGroup;

  constructor(
    private fb: FormBuilder,
    private auth: AuthService,
    private router: Router,
    private resetPassword: ResetPasswordService,
    private loaderService: LoaderService,
  ) {
    super();
    this.emailForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
    });
    this.requestForm = this.fb.group({
      username: ['', [Validators.required, Validators.minLength(5)]],
      idNumber: ['', [Validators.required, Validators.pattern(/^[0-9]{6,10}$/)]],
    });
  }

  get username() {
    return this.requestForm.get('username');
  }

  get idNumber() {
    return this.requestForm.get('idNumber');
  }

  get email() {
    return this.emailForm.get('email');
  }

  setMode(mode: 'email' | 'username') {
    this.mode.set(mode);
    this.errorMessage.set(null);
  }

  sendEmail() {
    if (this.emailForm.invalid) {
      this.emailForm.markAllAsTouched();
      return;
    }
    if (this.isLoading()) return;

    this.errorMessage.set(null);
    this.isLoading.set(true);
    this.loaderService.showLoader();

    this.auth
      .passwordResetEmailRequest({ email: this.email!.value.trim() })
      .pipe(finalize(() => { this.isLoading.set(false); this.loaderService.hideLoader(); }))
      .subscribe({
        // The same confirmation is shown whether or not the email is registered.
        next: () => this.emailSent.set(true),
        error: () => this.errorMessage.set('No fue posible procesar la solicitud. Intente de nuevo.'),
      });
  }

  send() {
    if (this.requestForm.invalid) {
      this.requestForm.markAllAsTouched();
      return;
    }

    this.isLoading.set(true);
    this.loaderService.showLoader();

    const requestData: ResetPwRequest = {
      id_number: this.idNumber!.value,
      username: this.username!.value,
    };

    this.auth
      .passwordRequest(requestData)
      .pipe(finalize(() => { this.isLoading.set(false); this.loaderService.hideLoader(); }))
      .subscribe({
        next: (res) => {
          if (res.message) {
            this.errorMessage.set(res.message);
            return;
          }
          this.resetPassword.setToken(res.reset_token, res.expires_in_minutes);
          this.router.navigateByUrl('/confirm-password');
        },
        error: (err) => {
          this.errorMessage.set('Usuario y número de identificación no válidos');
        },
      });
  }
}
