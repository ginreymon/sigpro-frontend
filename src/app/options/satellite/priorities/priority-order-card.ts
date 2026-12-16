import { ChangeDetectionStrategy, Component, effect, input, output, viewChild } from '@angular/core';
import { DatePipe } from '@angular/common';
import { SatelliteOrder } from '../../../services/satellite/satellite-order-service';
import { UiDragHandle } from '../../../shared/elements/ui-drag-handle/ui-drag-handle';
import { UiButton } from '../../../shared/elements/ui-button/ui-button';
import { UiIcon } from '../../../shared/elements/ui-icon/ui-icon';
import { UiPriorityBadge } from '../../../shared/elements/ui-priority-badge/ui-priority-badge';
import { UiTooltipFixed } from '../../../shared/elements/ui-tooltip-fixed/ui-tooltip-fixed';

@Component({
  selector: 'app-priority-order-card',
  imports: [DatePipe, UiDragHandle, UiButton, UiIcon, UiPriorityBadge, UiTooltipFixed],
  templateUrl: './priority-order-card.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
})
export class PriorityOrderCard {
  item = input.required<SatelliteOrder>();
  rank = input.required<number>();
  draggable = input(true);
  showHandle = input(true); // false hides the drag handle (read-only lists)
  dragging = input(false);
  sendingSupplies = input(false);
  expanded = input(false);

  sendSupplies = output<void>();
  toggle = output<void>();

  handleDown = output<PointerEvent>();
  handleMove = output<PointerEvent>();
  handleUp = output<PointerEvent>();
  handleKey = output<KeyboardEvent>();

  private badge = viewChild.required<UiPriorityBadge>('badge');
  private lastRank: number | null = null;

  constructor() {
    // Small pop whenever the priority number changes (skipped on first render and for reduced motion).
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
}
