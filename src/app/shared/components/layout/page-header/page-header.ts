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
          <h1 class="text-xl sm:text-3xl font-semibold text-gray-800">{{ title() }}</h1>
          @if (subtitle()) {
            <p class="mt-1 text-sm text-slate-500">{{ subtitle() }}</p>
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
}
