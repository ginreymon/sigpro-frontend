import { Component, computed, input, output } from '@angular/core';
import { UiTooltipFixed } from '../../../../elements/ui-tooltip-fixed/ui-tooltip-fixed';

// Table header text: wraps to at most 2 lines, breaks overlong words so it never stretches its column,
// and shows the full name in a fixed-position tooltip on hover and keyboard focus.
@Component({
  selector: 'app-header-label',
  imports: [UiTooltipFixed],
  template: `
    <app-ui-tooltip-fixed [message]="tooltip() ?? text()" [tooltip]="side()">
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
  // Side of the label where the tooltip opens.
  side = input<'top' | 'bottom' | 'left' | 'right'>('top');
  // plain: body-size text for row/color headers; otherwise the compact header-cell type of the matrix.
  plain = input(false);
  align = input<'left' | 'center'>('center');
  // Enter / Space on the focused label (mouse clicks are handled by the parent header cell).
  activate = output<void>();

  protected cls = computed(() =>
    'block min-w-14 max-w-28 lg:max-w-40 line-clamp-2 [overflow-wrap:anywhere] leading-tight outline-none transition-colors '
    + 'hover:text-brand-700 focus-visible:ring-2 focus-visible:ring-brand-300 dark:hover:text-brand-100 '
    + (this.align() === 'left' ? 'text-left ' : 'text-center ')
    + (this.plain()
      ? 'rounded text-sm font-medium text-gray-700 dark:text-slate-200'
      : 'rounded text-xs font-semibold text-slate-600 dark:text-slate-300'));
}
