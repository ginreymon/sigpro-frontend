import { Component, OnDestroy, OnInit, computed, signal } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { AuthLayout } from '../../../layouts/auth-layout/auth-layout';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../services/auth/auth-service';
import { LoginRequest, LoginChallenge, OAuthProvider, OAuthProviders } from '../../../models/auth/login-request';
import { LoaderService } from '../../../services/common/loader-service';
import { finalize } from 'rxjs/operators';
import { BaseAuthComponent } from '../../../common/classes/base-auth-component';
import { UiTogglePasswordBtn } from '../../../shared/elements/ui-toggle-password-btn/ui-toggle-password-btn';
import { UiFormActionBtn } from '../../../shared/elements/ui-form-action-btn/ui-form-action-btn';
import { UiErrorMessage } from '../../../shared/elements/ui-error-message/ui-error-message';
import { UiFormField } from '../../../shared/elements/ui-form-field/ui-form-field';
import { UiInput } from '../../../shared/elements/ui-input/ui-input';
import { UiIcon } from '../../../shared/elements/ui-icon/ui-icon';
import { ActivatedRoute, Router } from '@angular/router';
import { MenuService } from '../../../services/core/menu-service';

const SOCIAL_BUTTONS: { key: OAuthProvider; label: string; icon: string }[] = [
  { key: 'google', label: 'Continuar con Google', icon: 'google' },
  { key: 'microsoft', label: 'Continuar con Outlook', icon: 'microsoft' },
];

const OAUTH_ERRORS: Record<string, string> = {
  not_registered: 'Tu cuenta no está registrada en SIGPRO.',
  access_denied: 'Inicio de sesión cancelado.',
  email_not_verified: 'El correo de tu cuenta no está verificado.',
};
const OAUTH_ERROR_DEFAULT = 'No se pudo iniciar sesión con el proveedor. Intenta de nuevo.';

@Component({
  selector: 'app-login',
  imports: [AuthLayout, RouterLink, ReactiveFormsModule, UiTogglePasswordBtn, UiFormActionBtn, UiErrorMessage, UiFormField, UiInput, UiIcon],
  templateUrl: './login.html',
  styleUrl: './login.css',
})
export class Login extends BaseAuthComponent implements OnInit, OnDestroy {
  loginForm: FormGroup;
  codeForm: FormGroup;
  // Set when an email login needs the emailed code (second step).
  challenge = signal<string | null>(null);
  resendIn = signal(0);
  private resendTimer: ReturnType<typeof setInterval> | null = null;
  // Social logins the backend has enabled; the buttons render only for those.
  private oauthProviders = signal<OAuthProviders | null>(null);
  socialButtons = computed(() => SOCIAL_BUTTONS.filter((b) => this.oauthProviders()?.[b.key]));
  oauthProvider = signal<OAuthProvider | null>(null);

  constructor(
    private fb: FormBuilder,
    private auth: AuthService,
    private router: Router,
    private route: ActivatedRoute,
    private menu: MenuService,
    private loaderService: LoaderService,
  ) {
    super();
    this.loginForm = this.fb.group({
      username: ['', [Validators.required, Validators.minLength(5)]],
      password: ['', [Validators.required, Validators.minLength(8)]],
    });
    this.codeForm = this.fb.group({
      code: ['', [Validators.required, Validators.pattern(/^\d{6}$/)]],
    });
  }

  get code() {
    return this.codeForm.get('code');
  }

  ngOnInit() {
    // The page loader stays up until the providers request settles, so the buttons never pop in late.
    this.loaderService.showLoader();
    this.auth.getOAuthProviders()
    .pipe(finalize(() => { if (!this.isLoading() && !this.entering) this.loaderService.hideLoader(); }))
    .subscribe({
      next: (providers) => this.oauthProviders.set(providers),
      error: () => {}, // no social buttons; the password login keeps working
    });

    // Coming back from the backend after a social login attempt.
    const params = this.route.snapshot.queryParamMap;
    const oauthError = params.get('oauth_error');
    if (oauthError) {
      this.errorMessage.set(OAUTH_ERRORS[oauthError] ?? OAUTH_ERROR_DEFAULT);
    } else if (params.get('oauth') === 'ok') {
      this.completeSocialLogin();
    }
  }

  socialLogin(provider: OAuthProvider) {
    this.oauthProvider.set(provider);
    this.errorMessage.set(null);
    window.location.href = this.auth.oauthStartUrl(provider);
  }

  private completeSocialLogin() {
    this.isLoading.set(true);
    this.loaderService.showLoader();
    this.auth.completeOAuthLogin()
    .pipe(finalize(() => this.endRequest()))
    .subscribe({
      next: () => this.enterApp(),
      error: () => this.errorMessage.set(OAUTH_ERROR_DEFAULT),
    });
  }

  ngOnDestroy() {
    this.stopResendTimer();
  }

  get username() {
    return this.loginForm.get('username');
  }

  get password() {
    return this.loginForm.get('password');
  }

  login() {
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    this.isLoading.set(true);
    this.loaderService.showLoader();
    this.auth.logout(false, false);
    const loginData: LoginRequest = this.loginForm.value;

    this.auth.login(loginData)
    .pipe(finalize(() => this.endRequest()))
    .subscribe({
      next: (res) => {
        if (res?.two_factor_required) {
          this.startChallenge(res);
          return;
        }
        this.enterApp();
      },
      error: (error) => {
        this.errorMessage.set(
          error?.error?.code === 'email_login_required'
            ? error.error.detail
            : 'Usuario o contraseña incorrectos',
        );
      },
    });
  }

  verifyCode() {
    const challenge = this.challenge();
    if (this.codeForm.invalid || !challenge) {
      this.codeForm.markAllAsTouched();
      return;
    }

    this.isLoading.set(true);
    this.errorMessage.set(null);
    this.loaderService.showLoader();
    this.auth.verifyLogin({ challenge, code: this.code!.value })
    .pipe(finalize(() => this.endRequest()))
    .subscribe({
      next: () => this.enterApp(),
      error: (error) => {
        this.errorMessage.set(error?.error?.detail ?? 'No se pudo verificar el código');
        // The challenge itself is gone: go back to the credentials step.
        if (error?.error?.code === 'invalid_challenge') this.cancelChallenge();
      },
    });
  }

  resendCode() {
    const challenge = this.challenge();
    if (!challenge || this.resendIn() > 0) return;

    this.isLoading.set(true);
    this.errorMessage.set(null);
    this.loaderService.showLoader();
    this.auth.resendLoginCode(challenge)
    .pipe(finalize(() => this.endRequest()))
    .subscribe({
      next: (res) => {
        this.codeForm.reset();
        this.startChallenge(res);
      },
      error: (error) => {
        this.errorMessage.set(error?.error?.detail ?? 'No se pudo reenviar el código');
        if (error?.error?.code === 'invalid_challenge') this.cancelChallenge();
      },
    });
  }

  cancelChallenge() {
    this.stopResendTimer();
    this.challenge.set(null);
    this.codeForm.reset();
    this.password?.reset();
  }

  // True from a successful login until the home page takes over the loader.
  private entering = false;

  private endRequest() {
    this.isLoading.set(false);
    if (!this.entering) this.loaderService.hideLoader();
  }

  /** Keeps the loader up through menu load and navigation so the login page never shows in between. */
  private enterApp() {
    this.entering = true;
    this.loaderService.showLoader();
    const done = () => { this.entering = false; this.loaderService.hideLoader(); };
    this.menu.loadMenu().subscribe({
      // Home keeps the loader on while its role view loads; hide only if navigation fails.
      next: () => this.router.navigateByUrl('/').then((ok) => { if (!ok) done(); }, done),
      error: done,
    });
  }

  private startChallenge(res: LoginChallenge) {
    this.challenge.set(res.challenge);
    this.resendIn.set(res.resend_in);
    this.stopResendTimer();
    this.resendTimer = setInterval(() => {
      this.resendIn.update((v) => Math.max(0, v - 1));
      if (this.resendIn() === 0) this.stopResendTimer();
    }, 1000);
  }

  private stopResendTimer() {
    if (this.resendTimer) clearInterval(this.resendTimer);
    this.resendTimer = null;
  }
}
