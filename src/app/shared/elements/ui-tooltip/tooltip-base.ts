import { Directive, Input, input } from '@angular/core';

@Directive()
export abstract class TooltipBase {
  readonly tooltip = input<'top' | 'bottom' | 'left' | 'right'>('top');
  @Input() message: string = '';
  /** Keeps the tooltip open while hovered: the 8px gap becomes transparent padding. */
  readonly interactive = input(false);

  protected get gap(): number { return this.interactive() ? 0 : 8; }

  protected get gapPadding(): string {
    if (!this.interactive()) return '';
    return { bottom: 'pt-2', left: 'pr-2', right: 'pl-2', top: 'pb-2' }[this.tooltip()];
  }

  protected get tooltipPosition(): string {
    switch (this.tooltip()) {
      case 'bottom': return 'top-full left-1/2 -translate-x-1/2 mt-2';
      case 'left':   return 'right-full top-1/2 -translate-y-1/2 mr-2';
      case 'right':  return 'left-full top-1/2 -translate-y-1/2 ml-2';
      default:       return 'bottom-full left-1/2 -translate-x-1/2 mb-2';
    }
  }

  protected computeFixedStyle(rect: DOMRect): Record<string, string> {
    const base: Record<string, string> = { position: 'fixed', zIndex: '9999' };
    switch (this.tooltip()) {
      case 'bottom':
        return { ...base, top: `${rect.bottom + this.gap}px`, left: `${rect.left + rect.width / 2}px`, transform: 'translateX(-50%)' };
      case 'left':
        return { ...base, top: `${rect.top + rect.height / 2}px`, left: `${rect.left - this.gap}px`, transform: 'translateX(-100%) translateY(-50%)' };
      case 'right':
        return { ...base, top: `${rect.top + rect.height / 2}px`, left: `${rect.right + this.gap}px`, transform: 'translateY(-50%)' };
      default:
        return { ...base, top: `${rect.top - this.gap}px`, left: `${rect.left + rect.width / 2}px`, transform: 'translateX(-50%) translateY(-100%)' };
    }
  }
}
