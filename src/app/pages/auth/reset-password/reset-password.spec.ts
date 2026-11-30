import { TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { ActivatedRoute, Router, provideRouter } from '@angular/router';
import { Subject, of, throwError } from 'rxjs';
import { AuthService } from '../../../services/auth/auth-service';
import { ResetPassword } from './reset-password';

function render(token: string | null, confirm = vi.fn(() => of({}))) {
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      { provide: AuthService, useValue: { passwordResetEmailConfirm: confirm } },
      { provide: ActivatedRoute, useValue: { snapshot: { queryParamMap: { get: () => token } } } },
    ],
  });
  const fixture = TestBed.createComponent(ResetPassword);
  fixture.detectChanges();
  const component = fixture.componentInstance;
  const fill = (password: string, confirmPassword: string) =>
    component.form.setValue({ password, confirmPassword });
  const text = () => (fixture.nativeElement as HTMLElement).textContent ?? '';
  return { fixture, component, confirm, fill, text };
}

const apiError = (status: number, code: string, errors = {}) =>
  new HttpErrorResponse({ status, error: { detail: 'x', code, errors } });

describe('ResetPassword', () => {
  it('shows the dead-link state and never calls the API when the token is missing', () => {
    const { component, confirm, fill, text } = render(null);
    fill('Strong-Pass-123', 'Strong-Pass-123');
    component.submit();
    expect(component.linkInvalid()).toBe(true);
    expect(text()).toContain('Enlace no válido');
    expect(confirm).not.toHaveBeenCalled();
  });

  it('requires both fields', () => {
    const { component, confirm } = render('tok');
    component.submit();
    expect(component.form.invalid).toBe(true);
    expect(confirm).not.toHaveBeenCalled();
  });

  it('blocks submit when the confirmation does not match', () => {
    const { component, confirm, fill } = render('tok');
    fill('Strong-Pass-123', 'Different-Pass-1');
    component.submit();
    expect(confirm).not.toHaveBeenCalled();
  });

  it('submits once with the token and shows the success state', () => {
    const pending = new Subject<object>();
    const { fixture, component, confirm, fill, text } = render('tok', vi.fn(() => pending));
    fill('Strong-Pass-123', 'Strong-Pass-123');
    component.submit();
    component.submit(); // duplicate while loading
    expect(confirm).toHaveBeenCalledTimes(1);
    expect(confirm).toHaveBeenCalledWith({
      token: 'tok',
      new_password: 'Strong-Pass-123',
      confirm_password: 'Strong-Pass-123',
    });
    pending.next({});
    pending.complete();
    fixture.detectChanges();
    expect(component.passwordChanged()).toBe(true);
    expect(text()).toContain('Contraseña actualizada');
    expect(fixture.nativeElement.querySelector('form')).toBeNull();
  });

  it('goes to login from the success state without any session', () => {
    const { component } = render('tok');
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    component.toLogin();
    expect(navigate).toHaveBeenCalledWith('/login');
  });

  it('shows the dead-link state for an invalid or expired token', () => {
    const { fixture, component, fill, text } = render('tok', vi.fn(() => throwError(() => apiError(400, 'invalid_token'))));
    fill('Strong-Pass-123', 'Strong-Pass-123');
    component.submit();
    fixture.detectChanges();
    expect(component.linkInvalid()).toBe(true);
    expect(text()).toContain('inválido o venció');
  });

  it('keeps the form and shows the policy error for a weak password', () => {
    const error = apiError(400, 'validation_error', { new_password: ['Esta contraseña es demasiado común.'] });
    const { fixture, component, fill, text } = render('tok', vi.fn(() => throwError(() => error)));
    fill('Password-1234', 'Password-1234');
    component.submit();
    fixture.detectChanges();
    expect(component.linkInvalid()).toBe(false);
    expect(component.passwordChanged()).toBe(false);
    expect(text()).toContain('demasiado común');
  });

  it('shows a lockout message when throttled', () => {
    const { fixture, component, fill, text } = render('tok', vi.fn(() => throwError(() => apiError(429, 'too_many_attempts'))));
    fill('Strong-Pass-123', 'Strong-Pass-123');
    component.submit();
    fixture.detectChanges();
    expect(text()).toContain('Demasiados intentos');
  });
});
