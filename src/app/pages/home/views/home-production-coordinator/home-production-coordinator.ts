import { Component, inject } from '@angular/core';
import { HomeProductivityCard } from '../../../../shared/components/production/cards/home-productivity-card/home-productivity-card';
import { ProductivityService } from '../../../../services/production/productivity-service';
import { HomeCoordinatorBase } from '../../../../common/classes/home-coordinator-base';
import { AREA_PANELS } from '../../../../common/config/area-panel-config';

@Component({
  selector: 'app-home-production-coordinator',
  imports: [HomeProductivityCard],
  templateUrl: './home-production-coordinator.html',
})
export class HomeProductionCoordinator extends HomeCoordinatorBase {
  protected readonly productivityService = inject(ProductivityService);

  constructor() {
    super();
    this.initCoordinator();
  }

  goToPanel(): void {
    this.router.navigateByUrl(AREA_PANELS.production.route);
  }
}
