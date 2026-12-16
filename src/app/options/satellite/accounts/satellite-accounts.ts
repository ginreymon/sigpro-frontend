import { Component, inject } from '@angular/core';
import { Users, USERS_PAGE_IMPORTS } from '../../admin/users/users';
import { SatelliteAccountService } from '../../../services/user/satellite-account-service';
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

  protected override get emailRequired() {
    return true;
  }

  protected override get roleVisible() {
    return false;
  }

  protected override initialFilters() {
    return { is_satellite: true };
  }

  protected override employeeScope() {
    return { is_satellite: true };
  }

  protected override initializeModelForm(): void {
    super.initializeModelForm();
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

  protected override buildPayload() {
    const { group_id, ...payload } = super.buildPayload();
    return payload;
  }

  protected override createRequest(payload: Record<string, any>) {
    return this.satelliteAccountService.create(payload);
  }

  protected override updateRequest(id: number, payload: Record<string, any>) {
    return this.satelliteAccountService.update(id, payload);
  }
}
