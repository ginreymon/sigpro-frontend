import { Component, computed, input, output } from '@angular/core';
import { UiTooltipFixed } from '../../../../elements/ui-tooltip-fixed/ui-tooltip-fixed';

// Table header text: wraps to at most 2 lines, breaks overlong words so it never stretches its column,
// and shows the full name in a fixed-position tooltip on hover and keyboard focus.
@Component({
  selector: 'app-header-label',
  imports: [UiTooltipFixed],
  template: `
    <app-ui-tooltip-fixed [message]="tooltip() ?? text()">
      <span
        tabindex="0"
        [attr.aria-label]="tooltip() ?? text()"
        [class]="cls()"
        (keydown.enter)="activate.emit()"
        (keydown.space)="$event.preventDefault(); activate.emit()">{{ text() }}</span>
    </app-ui-tooltip-fixed>
  `,
})
export class HeaderLabel {
  text = input.required<string>();
  tooltip = input<string | null>(null);
  // plain: bold text for row/color headers; otherwise a pill for size/field headers.
  plain = input(false);
  align = input<'left' | 'center'>('center');
  // Enter / Space on the focused label (mouse clicks are handled by the parent header cell).
  activate = output<void>();

  protected cls = computed(() =>
    'block min-w-14 max-w-28 lg:max-w-40 line-clamp-2 [overflow-wrap:anywhere] leading-tight text-gray-700 outline-none transition-colors '
    + 'hover:text-brand-700 focus-visible:ring-2 focus-visible:ring-brand-300 dark:text-slate-200 dark:hover:text-brand-100 '
    + (this.align() === 'left' ? 'text-left ' : 'text-center ')
    + (this.plain()
      ? 'rounded text-sm font-medium'
      : 'rounded-2xl bg-gray-100 px-3 py-1 text-xs font-semibold dark:bg-slate-700'));
}
