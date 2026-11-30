import { Component, computed, inject, input } from '@angular/core';
import { ProductionContextService } from '../../../../../services/production/production-context-service';
import { formatLocalDateTime } from '../../../../../common/functions/date-utils';

/**
 * Compact "module information" strip of the process homes. Purely presentational: it reuses the
 * module row already requested by the shift card (no extra request).
 */
@Component({
  selector: 'app-home-module-info-card',
  host: { class: 'block' },
  templateUrl: './home-module-info-card.html',
})
export class HomeModuleInfoCard {
  /** Module of the active session. */
  readonly moduleId = input<number | null | undefined>(null);
  /** True while the parent still loads the session (module unknown yet): keeps the skeleton so the row does not pop in. */
  readonly pending = input(false);

  private readonly context = inject(ProductionContextService);

  /** Only info of the current module counts; anything else is a stale value of another page. */
  private readonly info = computed(() => {
    const i = this.context.moduleInfo();
    return i && i.module_id === this.moduleId() ? i : null;
  });

  // A session without module never requests the summary: show dashes instead of an endless skeleton.
  readonly loading = computed(() => this.pending() || (this.moduleId() != null && this.info() === null));
  readonly failed = computed(() => this.info()?.failed === true);
  readonly location = computed(() => this.info()?.location || '—');
  readonly description = computed(() => this.info()?.description || '—');
  readonly startedAt = computed(() => formatLocalDateTime(this.info()?.started_at) || '—');
}
