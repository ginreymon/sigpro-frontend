import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * Shared header of the production panels: title + optional subtitle, a right-side
 * actions slot (`[header-actions]`) and a full-width toolbar slot (`[header-toolbar]`).
 * Meant to be projected into the `[panel-header]` slot of `app-panel-layout`.
 */
@Component({
  selector: 'app-page-header',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex flex-col gap-3">
      <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div class="min-w-0 my-3">
          <div [class]="'flex gap-x-2 ' + (compact() ? 'flex-row flex-wrap items-baseline' : 'flex-col sm:flex-row sm:flex-wrap sm:items-baseline')">
            @if (eyebrow()) {
              <p [class]="'font-normal text-slate-600 ' + (compact() ? 'text-base' : 'text-base sm:text-xl')">{{ eyebrow() }}</p>
            }
            <h1 [class]="'break-words font-semibold leading-tight ' + (compact() ? 'text-lg sm:text-xl' : 'text-xl sm:text-3xl') + (tone() === 'brand' ? ' text-brand-700' : ' text-gray-800')">{{ title() }}</h1>
          </div>
          @if (subtitle()) {
            <p class="mt-1 text-sm text-slate-600">{{ subtitle() }}</p>
          }
        </div>
        <ng-content select="[header-actions]"></ng-content>
      </div>
      <ng-content select="[header-toolbar]"></ng-content>
    </div>
  `,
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
