import { Component, inject } from '@angular/core';
import { HomeProductivityCard } from '../../../../shared/components/production/cards/home-productivity-card/home-productivity-card';
import { StampingProductivityService } from '../../../../services/stamping/stamping-productivity-service';
import { HomeCoordinatorBase } from '../../../../common/classes/home-coordinator-base';
import { AREA_PANELS } from '../../../../common/config/area-panel-config';

@Component({
  selector: 'app-home-stamping-coordinator',
  imports: [HomeProductivityCard],
  templateUrl: './home-stamping-coordinator.html',
})
export class HomeStampingCoordinator extends HomeCoordinatorBase {
  protected readonly productivityService = inject(StampingProductivityService);

  constructor() {
    super();
    this.initCoordinator();
  }

  goToPanel(): void {
    this.router.navigateByUrl(AREA_PANELS.stamping.route);
  }
}
