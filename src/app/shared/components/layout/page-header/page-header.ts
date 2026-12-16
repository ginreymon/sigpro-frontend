import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * Shared header of the production panels: title + optional subtitle, a right-side
 * actions slot (`[header-actions]`) and a full-width toolbar slot (`[header-toolbar]`).
 * Meant to be projected into the `[panel-header]` slot of `app-panel-layout`.
 */
@Component({
  selector: 'app-page-header',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './page-header.html',
})
export class PageHeader {
  readonly title = input.required<string>();
  readonly subtitle = input('');
  /** Quiet line above the title (e.g. the greeting); the title then reads as the anchor. */
  readonly eyebrow = input('');
  /** `brand` colours the title with the brand token (used for the user name on Home). */
  readonly tone = input<'default' | 'brand'>('default');
  /** Small, single-line title at every size (e.g. the Home greeting) instead of the big page title. */
  readonly compact = input(false);
}
