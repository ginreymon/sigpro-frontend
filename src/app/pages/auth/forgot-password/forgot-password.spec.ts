import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { AuthService } from '../../../services/auth/auth-service';
import { ForgotPassword } from './forgot-password';

function render(request = vi.fn(() => of({ message: 'ok' })), passwordRequest = vi.fn(() => of({ message: 'Datos inválidos' }))) {
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      { provide: AuthService, useValue: { passwordResetEmailRequest: request, passwordRequest } },
    ],
  });
  const fixture = TestBed.createComponent(ForgotPassword);
  fixture.detectChanges();
  const text = () => (fixture.nativeElement as HTMLElement).textContent ?? '';
  return { fixture, component: fixture.componentInstance, request, passwordRequest, text };
}

describe('ForgotPassword', () => {
  it('starts in email mode', () => {
    const { component, text } = render();
    expect(component.mode()).toBe('email');
    expect(text()).toContain('Correo electrónico');
  });

  it('validates the email and does not call the API when invalid', () => {
    const { component, request } = render();
    component.emailForm.setValue({ email: 'not-an-email' });
    component.sendEmail();
    expect(component.email?.invalid).toBe(true);
    expect(request).not.toHaveBeenCalled();
  });

  it('shows the same confirmation after a valid request', () => {
    const { fixture, component, request, text } = render();
    component.emailForm.setValue({ email: 'jdoe@reymon.com.co' });
    component.sendEmail();
    fixture.detectChanges();
    expect(request).toHaveBeenCalledWith({ email: 'jdoe@reymon.com.co' });
    expect(component.emailSent()).toBe(true);
    expect(text()).toContain('Si el correo está registrado');
  });

  it('shows an error and no confirmation when the request fails', () => {
    const { component } = render(vi.fn(() => throwError(() => new Error('down'))));
    component.emailForm.setValue({ email: 'jdoe@reymon.com.co' });
    component.sendEmail();
    expect(component.emailSent()).toBe(false);
    expect(component.errorMessage()).toBeTruthy();
  });

  it('keeps the username + document flow reachable and untouched', () => {
    const { fixture, component, passwordRequest, request, text } = render();
    component.setMode('username');
    fixture.detectChanges();
    expect(text()).toContain('Número de documento');
    component.requestForm.setValue({ username: 'jdoe123', idNumber: '12345678' });
    component.send();
    expect(passwordRequest).toHaveBeenCalledWith({ id_number: '12345678', username: 'jdoe123' });
    expect(request).not.toHaveBeenCalled();
  });
});
