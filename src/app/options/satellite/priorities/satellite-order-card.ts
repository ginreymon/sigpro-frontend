import { ChangeDetectionStrategy, Component, computed, effect, input, viewChild } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { SatelliteOrder } from '../../../services/satellite/satellite-order-service';
import { UiIcon } from '../../../shared/elements/ui-icon/ui-icon';
import { UiPriorityBadge } from '../../../shared/elements/ui-priority-badge/ui-priority-badge';
import { UiTooltipFixed } from '../../../shared/elements/ui-tooltip-fixed/ui-tooltip-fixed';

/**
 * Read-only variant of `PriorityOrderCard` for the satellite home: same look and status indicators,
 * no drag handle and no supply-submission action. The whole card is a link to the OP detail
 * (`/satellites/:uuid/production-orders/:type/:number`).
 */
@Component({
  selector: 'app-satellite-order-card',
  imports: [DatePipe, RouterLink, UiIcon, UiPriorityBadge, UiTooltipFixed],
  templateUrl: './satellite-order-card.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
})
export class SatelliteOrderCard {
  readonly item = input.required<SatelliteOrder>();
  readonly rank = input.required<number>();
  readonly satelliteUuid = input.required<string | null>();

  private readonly badge = viewChild.required<UiPriorityBadge>('badge');
  private lastRank: number | null = null;

  constructor() {
    // Same pop as PriorityOrderCard when the priority number changes (skipped on first render and for reduced motion).
    effect(() => {
      const rank = this.rank();
      const el = this.badge().circle().nativeElement;
      const changed = this.lastRank !== null && this.lastRank !== rank;
      this.lastRank = rank;
      if (changed && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        el.animate(
          [{ transform: 'scale(0.78)', opacity: 0.55 }, { transform: 'scale(1)', opacity: 1 }],
          { duration: 220, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
        );
      }
    });
  }

  /** Detail route; null (no link) until the satellite is known. */
  protected readonly link = computed(() => {
    const uuid = this.satelliteUuid();
    const { documentType, documentNumber } = this.item();
    return uuid ? ['/satellites', uuid, 'production-orders', documentType, documentNumber] : null;
  });

  protected readonly label = computed(() => {
    const { documentType, documentNumber, reference, inputsSent } = this.item();
    return `Ver el detalle de la orden ${documentType} ${documentNumber}, ${reference}, prioridad ${this.rank()}${inputsSent ? ', insumos ya enviados' : ''}`;
  });
}
