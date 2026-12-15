import { ChangeDetectionStrategy, Component, ElementRef, input, viewChild } from '@angular/core';
import { UiIcon } from '../ui-icon/ui-icon';

/** Priority number in a circle, with an envelope badge at its top-right corner when the priority was sent. */
@Component({
  selector: 'app-ui-priority-badge',
  imports: [UiIcon],
  templateUrl: './ui-priority-badge.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex shrink-0' },
})
export class UiPriorityBadge {
  readonly rank = input.required<number>();
  /** True when the item was sent as a priority (selectionMode !== null). */
  readonly sent = input(false);
  readonly dragging = input(false);

  /** The number circle, exposed so the parent can animate it. */
  readonly circle = viewChild.required<ElementRef<HTMLElement>>('circle');
}
