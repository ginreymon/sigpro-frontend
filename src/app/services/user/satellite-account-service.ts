import { Injectable } from '@angular/core';
import { BaseCrudService } from '../common/base-crud-service';
import { User } from '../../models/user/user';

/** Create/update of satellite accounts: the backend resolves the role, so no role is ever sent. */
@Injectable({
  providedIn: 'root',
})
export class SatelliteAccountService extends BaseCrudService<User> {
  protected override _endpoint: string = '/user/satellite-account/';
}
