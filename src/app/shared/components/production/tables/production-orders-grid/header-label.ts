import { Component, computed, input, output } from '@angular/core';
import { UiTooltipFixed } from '../../../../elements/ui-tooltip-fixed/ui-tooltip-fixed';

// Table header text: wraps to at most 2 lines, breaks overlong words so it never stretches its column,
// and shows the full name in a fixed-position tooltip on hover and keyboard focus.
@Component({
  selector: 'app-header-label',
  imports: [UiTooltipFixed],
  template: `
    <app-ui-tooltip-fixed [message]="showTooltip() ? (tooltip() ?? text()) : ''">
      <span
        tabindex="0"
        [attr.aria-label]="order() ? order() + '. ' + (tooltip() ?? text()) : (tooltip() ?? text())"
        [class]="cls()"
        (keydown.enter)="activate.emit()"
        (keydown.space)="$event.preventDefault(); activate.emit()">@if(order()){<span aria-hidden="true" class="inline-flex h-4 min-w-4 shrink-0 items-center justify-center rounded px-1 text-[10px] font-semibold leading-none tabular-nums bg-brand-600 text-white dark:bg-brand-300 dark:text-brand-900">{{ order() }}</span>}<span class="block min-w-0 line-clamp-2 [overflow-wrap:anywhere] leading-tight">{{ text() }}</span></span>
    </app-ui-tooltip-fixed>
  `,
})
export class HeaderLabel {
  text = input.required<string>();
  tooltip = input<string | null>(null);
  // false hides the hover tooltip (aria-label is kept).
  showTooltip = input(true);
  // plain: body-size text for row/color headers; otherwise the compact header-cell type of the matrix.
  plain = input(false);
  align = input<'left' | 'center'>('center');
  // Selection sequence chip before the text (outside the line clamp, so it is never cut); null/0 = not selected.
  order = input<number | null | undefined>(null);
  // Enter / Space on the focused label (mouse clicks are handled by the parent header cell).
  activate = output<void>();

  protected cls = computed(() =>
    'flex items-center gap-1.5 min-w-14 max-w-28 lg:max-w-40 outline-none transition-colors '
    + 'hover:text-brand-700 focus-visible:ring-2 focus-visible:ring-brand-300 dark:hover:text-brand-100 '
    + (this.align() === 'left' ? 'justify-start text-left ' : 'justify-center text-center ')
    + (this.plain()
      ? 'rounded text-sm font-medium text-gray-700 dark:text-slate-200'
      : 'rounded text-xs font-semibold text-slate-600 dark:text-slate-300'));
}
