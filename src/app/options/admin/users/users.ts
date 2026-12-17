import { Component, signal } from '@angular/core';
import { WorkSpaceLayout } from '../../../layouts/work-space-layout/work-space-layout';
import { DataTable } from '../../../shared/components/table/data-table/data-table';
import { EmployeeDirectoryService } from '../../../services/user/employee-directory-service';
import { Employee } from '../../../models/production/employee';
import { SideModalLayout } from '../../../shared/components/layout/side-modal-layout/side-modal-layout';
import { ModalLayout } from '../../../shared/components/layout/modal-layout/modal-layout';
import { TableTemplate } from '../../../directives/table-template';
import { UiLabelButton } from '../../../shared/elements/ui-label-button/ui-label-button';
import { BaseCrudPage } from '../../../common/classes/base-crud-page';
import { RoleService } from '../../../services/user/role-service';
import { Role } from '../../../models/user/role';
import { UiFormField } from '../../../shared/elements/ui-form-field/ui-form-field';
import { UiSelectAccordionItem } from '../../../shared/elements/ui-select-accordion-item/ui-select-accordion-item';
import { UiFormSection } from '../../../shared/elements/ui-form-section/ui-form-section';
import { ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../../../services/auth/auth-service';
import { UiInput } from '../../../shared/elements/ui-input/ui-input';
import { UiErrorMessage } from '../../../shared/elements/ui-error-message/ui-error-message';
import { UiTogglePasswordBtn } from '../../../shared/elements/ui-toggle-password-btn/ui-toggle-password-btn';
import { UiValidationIcon } from '../../../shared/elements/ui-validation-icon/ui-validation-icon';
import { RegisterRequest } from '../../../models/auth/register-request';
import { UserService } from '../../../services/user/user-service';
import { User } from '../../../models/user/user';
import { UiBadge } from "../../../shared/elements/ui-badge/ui-badge";
import { TableActionEvent } from '../../../common/interfaces/table-action-event';
import { CharSquare } from "../../../shared/components/widgets/char-square/char-square";
import { UiCombobox } from '../../../shared/elements/ui-combobox/ui-combobox';
import { TableColumn } from '../../../common/interfaces/table-column';
import { NgTemplateOutlet, TitleCasePipe } from '@angular/common';
import { apiNonFieldErrors } from '../../../common/functions/api-error';
import { PICKUP_WEEKDAYS, pickupWeekdaysText } from '../../../common/functions/pickup-weekdays';


/** Shared by `Users` and the pages that reuse its template (e.g. satellite accounts). */
export const USERS_PAGE_IMPORTS = [
    WorkSpaceLayout,
    DataTable,
    TableTemplate,
    SideModalLayout,
    ModalLayout,
    UiLabelButton,   
    UiFormField,
    UiFormSection,
    UiSelectAccordionItem,
    ReactiveFormsModule,
    UiInput,
    UiErrorMessage,
    UiTogglePasswordBtn,
    UiValidationIcon,
    UiBadge,
    CharSquare,
    UiCombobox,
    TitleCasePipe,
    NgTemplateOutlet,
];

@Component({
  selector: 'app-users',
  imports: USERS_PAGE_IMPORTS,
  templateUrl: './users.html',
  styleUrl: './users.css',
})
export class Users extends BaseCrudPage<User> {
  protected override entityName: string = 'Usuario';  
  roles = signal<Role[]>([]);
  showPassword = signal<boolean>(false);
  employees = signal<{ id: number; label: string; email?: string | null; company_name?: string | null }[]>([]);

  constructor(
    private employeeDirectoryService: EmployeeDirectoryService,
    private roleService: RoleService,
    private authService: AuthService,
    private userService: UserService,
  ) {
    super(userService);
    this.loadList(this.roleService, this.roles, false);
  }

  /** Extra query params for the `available` employees request; subclasses scope the list. */
  protected employeeScope(): Record<string, string | number | boolean> {
    return {};
  }

  /** Page variations; the defaults are the admin/users behavior. */
  protected get employeeLabel(): string {
    return this.employeeRequired ? 'Empleado' : 'Empleado (opcional)';
  }

  /** Whether the employee combobox goes above username/email (default: below). */
  protected get employeeFirst(): boolean {
    return false;
  }

  protected get employeePlaceholder(): string {
    return this.employeeRequired ? 'Buscar por nombre o cédula' : 'Sin empleado - buscar por nombre o cédula';
  }

  /** Text of one option of the employee combobox. */
  protected employeeOptionLabel(e: Employee): string {
    return `${e.first_name} ${e.last_name1} - ${e.id_number}${e.is_satellite ? ' - SATELITE' : ''}`;
  }

  protected get emailRequired(): boolean {
    return false;
  }

  protected get roleVisible(): boolean {
    return true;
  }

  /** Whether the form shows the weekly pickup days (satellite accounts); needs a `pickup_weekdays` control. */
  protected get pickupDaysVisible(): boolean {
    return false;
  }

  protected readonly pickupWeekdays = PICKUP_WEEKDAYS;
  protected readonly pickupWeekdaysText = pickupWeekdaysText;

  isPickupDay(day: number) {
    return (this.modelForm.get('pickup_weekdays')?.value as number[] | null)?.includes(day) ?? false;
  }

  togglePickupDay(day: number) {
    const control = this.modelForm.get('pickup_weekdays');
    const current: number[] = control?.value ?? [];
    control?.setValue(current.includes(day) ? current.filter((d) => d !== day) : [...current, day].sort());
    control?.markAsDirty();
  }

  /** Whether the account must be linked to an employee. */
  protected get employeeRequired(): boolean {
    return false;
  }

  protected override get actions() {
    return {
      ...super.actions,
      delete: { enabled: false },
    }
  }

  protected override get columns(): TableColumn<User>[] {
    return [
      { field: 'username', label: 'Usuario' },
      { field: 'email', label: 'Correo' },
      { type: 'template', label: 'Empleado', templateName: 'employeeTemplate' },
      { type: 'template', label: 'Rol', templateName: 'roleTemplate' },
      { type: 'template', label: 'Estado', templateName: 'userStatusTemplate' },
      { type: 'template', label: 'Acciones', templateName: 'accountActionTemplate', align: 'center' },
    ];
  }

  protected override initializeModelForm(): void {
    const passwordValidators =
      this.actionType == 'create' ? [Validators.required, Validators.minLength(8)] : [];

    this.modelForm = this.fb.group({
      username: [
        '',
        [Validators.required, Validators.minLength(8), Validators.pattern(/^[A-Za-z0-9._]+$/)],
      ],
      email: ['', this.emailRequired ? [Validators.required, Validators.email] : [Validators.email]],
      employee_local_id: [null, this.employeeRequired ? [Validators.required] : []],
      password: [null, passwordValidators],
      confirmPassword: [null, passwordValidators],
      role: [null, this.roleVisible ? Validators.required : []],
    });
  }

  get username() {
    return this.modelForm.get('username');
  }

  get employeeId() {
    return this.modelForm.get('employee_local_id');
  }

  get email() {
    return this.modelForm.get('email');
  }

  get password() {
    return this.modelForm.get('password');
  }

  get confirmPassword() {
    return this.modelForm.get('confirmPassword');
  }

  get role() {
    return this.modelForm.get('role');
  }

  get passwordsMatch() {
    return this.password?.value && this.password?.value === this.confirmPassword?.value;
  }

  protected override actionHandler(event: TableActionEvent<User>): void {
    super.actionHandler(event);

    if (event.type == 'create') {
      this.initializeModelForm();
      this.loadEmployees();
    }

    if (event.type == 'edit') {
      this.modelForm.patchValue({
        username: event.obj.username,
        email: event.obj.email ?? '',
        employee_local_id: event.obj.employee?.id ?? null,
        role: event.obj.groups[0]?.id ?? null,
      });
      this.loadEmployees(event.obj.id);
    }
  }

  private loadEmployees(userId?: number) {
    this.employeeDirectoryService.available(userId, this.employeeScope()).subscribe((list) =>
      this.employees.set(
        list.map((e) => ({
          id: e.id,
          label: this.employeeOptionLabel(e),
          email: e.email,
          company_name: e.company_name,
        })),
      ),
    );
  }

  protected override submit(): void {
    if (!this.validateModelForm()) return;

    if ((this.actionType === 'create' || this.password?.value) && !this.passwordsMatch) {
      this.confirmPassword?.markAsTouched();
      return;
    }

    this.loaderService.showLoader();

    const payload = this.buildPayload();
    const request$ =
      this.actionType == 'create' ? this.createRequest(payload) : this.updateRequest(this.rowObject.id!, payload);

    request$.subscribe({
      next: () => {
        this.closeModelForm();
        const actionText = this.actionType === 'create' ? 'creada' : 'actualizada';
        this.dialogService.openToast('Proceso exitoso', `La cuenta fue ${actionText} correctamente.`, 'check');
        this.reload(() => this.loaderService.hideLoader());
      },
      error: (err) => {
        this.loaderService.hideLoader();
        const hasFieldErrors = this.markServerFieldErrors(err);
        this.errorMessage.set(
          hasFieldErrors
            ? 'Uno o varios campos tienen errores. Revisa los campos marcados.'
            : (apiNonFieldErrors(err)[0] ?? 'Ocurrió un error. Intente nuevamente.'),
        )
      },
    });
  }

  protected buildPayload(): Record<string, any> {
    const { username, email, password, employee_local_id, role } = this.modelForm.value;
    return {
      username,
      email: email || null,
      employee_local_id: employee_local_id ?? null,
      group_id: role,
      ...(password ? { password } : {}),
    };
  }

  protected createRequest(payload: Record<string, any>) {
    return this.authService.registerRequest(payload as RegisterRequest);
  }

  protected updateRequest(id: number, payload: Record<string, any>) {
    return this.userService.update(id, payload);
  }

  activateAccount(obj: User) {
    const label = obj.is_active ? 'Desactivar' : 'Activar';
    const title = `${label} cuenta`;
    this.dialogService.openConfirm(title, '¿Está seguro de realizar esta acción?', label, () => {
      this.loaderService.showLoader();
      const user: Partial<User> = { is_active: !obj.is_active };
      this.userService
        .update(obj.id, user)
        .subscribe({
          next: () => {
            this.dialogService.closeConfirm();
            const actionText = obj.is_active ? 'desactivada' : 'activada';
            this.dialogService.openToast('Proceso exitoso', `La cuenta "${obj.username}" fue ${actionText} correctamente.`, 'check');
            this.reload(() => this.loaderService.hideLoader());
          },
          error: () => {
            this.loaderService.hideLoader();
            this.dialogService.closeConfirm();
          },
        });
    });
  } 

  isSelected(id: number) {
    return this.role?.value == id;
  }

  toggleShowPassword(value: boolean) {
    this.showPassword.set(value);
  }

  toggleRole(id: number) {
    const newValue = this.isSelected(id) ? null : id;
    this.role?.setValue(newValue);
    this.role?.markAsTouched();
  }
}
