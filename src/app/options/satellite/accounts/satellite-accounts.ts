import { Component } from '@angular/core';
import { Users, USERS_PAGE_IMPORTS } from '../../admin/users/users';

/** Same page as admin/users, restricted to accounts linked to satellite employees. */
@Component({
  selector: 'app-satellite-accounts',
  imports: USERS_PAGE_IMPORTS,
  templateUrl: '../../admin/users/users.html',
  styleUrl: '../../admin/users/users.css',
})
export class SatelliteAccounts extends Users {
  protected override get employeeRequired() {
    return true;
  }

  protected override initialFilters() {
    return { is_satellite: true };
  }

  protected override employeeScope() {
    return { is_satellite: true };
  }
}
