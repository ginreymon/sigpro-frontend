import { TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { Subject, of, throwError } from 'rxjs';
import { AuthService } from '../../../../services/auth/auth-service';
import { DialogService } from '../../../../services/common/dialog-service';
import { ChangePasswordModal } from './change-password-modal';

function render(changePassword = vi.fn(() => of({}))) {
  TestBed.configureTestingModule({ providers: [{ provide: AuthService, useValue: { changePassword } }] });
  const openToast = vi.spyOn(TestBed.inject(DialogService), 'openToast').mockImplementation(() => {});
  const fixture = TestBed.createComponent(ChangePasswordModal);
  fixture.componentInstance.visible = true;
  const closed = vi.fn();
  fixture.componentInstance.closed.subscribe(closed);
  fixture.detectChanges();
  const component = fixture.componentInstance;
  const fill = (old: string, next: string, confirm: string) =>
    component.form.setValue({ oldPassword: old, newPassword: next, confirmPassword: confirm });
  return { fixture, component, changePassword, openToast, closed, fill };
}

describe('ChangePasswordModal', () => {
  it('requires all fields and does not call the API', () => {
    const { component, changePassword } = render();
    component.submit();
    expect(component.form.invalid).toBe(true);
    expect(component.oldPassword.touched).toBe(true);
    expect(changePassword).not.toHaveBeenCalled();
  });

  it('blocks submit when the confirmation does not match', () => {
    const { fixture, component, changePassword, fill } = render();
    fill('oldpass123', 'newpass1234', 'different123');
    component.submit();
    fixture.detectChanges();
    expect(component.form.errors?.['mismatch']).toBe(true);
    expect(changePassword).not.toHaveBeenCalled();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Las contraseñas no coinciden');
  });

  it('blocks submit when the new password equals the current one', () => {
    const { component, changePassword, fill } = render();
    fill('samepass123', 'samepass123', 'samepass123');
    component.submit();
    expect(component.form.errors?.['samePassword']).toBe(true);
    expect(changePassword).not.toHaveBeenCalled();
  });

  it('submits once, clears the fields, toasts and closes on success', () => {
    const pending = new Subject<object>();
    const { component, changePassword, openToast, closed, fill } = render(vi.fn(() => pending));
    fill('oldpass123', 'newpass1234', 'newpass1234');
    component.submit();
    component.submit(); // duplicate submit while loading
    expect(changePassword).toHaveBeenCalledTimes(1);
    expect(changePassword).toHaveBeenCalledWith({ old_password: 'oldpass123', new_password: 'newpass1234' });

    pending.next({});
    pending.complete();
    expect(openToast).toHaveBeenCalledTimes(1);
    expect(closed).toHaveBeenCalledTimes(1);
    expect(component.form.getRawValue()).toEqual({ oldPassword: '', newPassword: '', confirmPassword: '' });
    expect(component.isLoading()).toBe(false);
  });

  it('shows wrong_password inline on the current field, without toast', () => {
    const error = new HttpErrorResponse({
      status: 400,
      error: { detail: 'La contraseña actual es incorrecta.', code: 'wrong_password', errors: {} },
    });
    const { fixture, component, openToast, closed, fill } = render(vi.fn(() => throwError(() => error)));
    fill('badpass123', 'newpass1234', 'newpass1234');
    component.submit();
    fixture.detectChanges();
    expect(component.oldPassword.errors?.['serverError']).toBe('La contraseña actual es incorrecta.');
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('La contraseña actual es incorrecta.');
    expect(openToast).not.toHaveBeenCalled();
    expect(closed).not.toHaveBeenCalled();
    expect(component.form.controls.newPassword.value).toBe('newpass1234');
  });
});
