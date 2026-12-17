import { Component, inject } from '@angular/core';
import { Users, USERS_PAGE_IMPORTS } from '../../admin/users/users';
import { SatelliteAccountService } from '../../../services/user/satellite-account-service';
import { User } from '../../../models/user/user';
import { TableActionEvent } from '../../../common/interfaces/table-action-event';
import { Employee } from '../../../models/production/employee';
import { satelliteUsername } from '../../../common/functions/satellite-username';

/** Same page as admin/users, restricted to satellite accounts; the backend assigns their role. */
@Component({
  selector: 'app-satellite-accounts',
  imports: USERS_PAGE_IMPORTS,
  templateUrl: '../../admin/users/users.html',
  styleUrl: '../../admin/users/users.css',
})
export class SatelliteAccounts extends Users {
  private satelliteAccountService = inject(SatelliteAccountService);

  protected override get employeeRequired() {
    return true;
  }

  protected override get employeeLabel() {
    return 'Satélite';
  }

  protected override get employeeFirst() {
    return true;
  }

  protected override get employeePlaceholder() {
    return 'Buscar por nombre o NIT, CC, etc.';
  }

  /** "Company Name - Document Number - Contact Name"; empty parts are skipped. */
  protected override employeeOptionLabel(e: Employee) {
    const contact = [e.first_name, e.last_name1].map((p) => p?.trim()).filter(Boolean).join(' ');
    return [e.company_name, e.id_number, contact]
      .map((p) => (p == null ? '' : String(p).trim()))
      .filter(Boolean)
      .join(' - ');
  }

  protected override get emailRequired() {
    return true;
  }

  protected override get roleVisible() {
    return false;
  }

  protected override get pickupDaysVisible() {
    return true;
  }

  protected override get columns() {
    const columns = super.columns;
    const status = columns.findIndex((c) => c.label === 'Estado');
    columns.splice(status, 0, { type: 'template', label: 'Días de recogida', templateName: 'pickupDaysTemplate' });
    return columns;
  }

  protected override initialFilters() {
    return { is_satellite: true };
  }

  protected override employeeScope() {
    return { is_satellite: true };
  }

  protected override initializeModelForm(): void {
    super.initializeModelForm();
    this.modelForm.addControl('pickup_weekdays', this.fb.control<number[]>([]));
    // On create, picking the satellite preloads its email and a username derived from its company name.
    this.employeeId?.valueChanges.subscribe((id) => {
      if (this.actionType !== 'create') return;
      const satellite = this.employees().find((e) => e.id === id);
      if (!satellite) return;
      this.modelForm.patchValue({
        email: satellite.email ?? '',
        username: satelliteUsername(satellite.company_name),
      });
    });
  }

  protected override actionHandler(event: TableActionEvent<User>): void {
    super.actionHandler(event);
    if (event.type == 'edit') {
      this.modelForm.patchValue({ pickup_weekdays: event.obj.pickup_weekdays ?? [] });
    }
  }

  protected override buildPayload() {
    const { group_id, ...payload } = super.buildPayload();
    return { ...payload, pickup_weekdays: this.modelForm.value.pickup_weekdays ?? [] };
  }

  protected override createRequest(payload: Record<string, any>) {
    return this.satelliteAccountService.create(payload);
  }

  protected override updateRequest(id: number, payload: Record<string, any>) {
    return this.satelliteAccountService.update(id, payload);
  }
}
