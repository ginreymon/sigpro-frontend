import { Directive, Input, input } from '@angular/core';

export type TooltipSide = 'top' | 'bottom' | 'left' | 'right';
export type TooltipPlacement = TooltipSide | `${TooltipSide}-start` | `${TooltipSide}-end`;

/** Minimum distance kept between a fixed tooltip and the viewport edge. */
const VIEWPORT_MARGIN = 8;
const OPPOSITE: Record<TooltipSide, TooltipSide> = { top: 'bottom', bottom: 'top', left: 'right', right: 'left' };

@Directive()
export abstract class TooltipBase {
  readonly tooltip = input<TooltipPlacement>('top');
  @Input() message: string = '';
  /** Keeps the tooltip open while hovered: the 8px gap becomes transparent padding. */
  readonly interactive = input(false);
  /** Side actually used by the fixed tooltip after a viewport flip; null until placed. */
  protected placedSide: TooltipSide | null = null;

  protected get gap(): number { return this.interactive() ? 0 : 8; }

  protected get side(): TooltipSide { return this.tooltip().split('-')[0] as TooltipSide; }

  protected get align(): 'start' | 'end' | 'center' {
    return (this.tooltip().split('-')[1] as 'start' | 'end' | undefined) ?? 'center';
  }

  protected get gapPadding(): string {
    if (!this.interactive()) return '';
    return { bottom: 'pt-2', left: 'pr-2', right: 'pl-2', top: 'pb-2' }[this.placedSide ?? this.side];
  }

  protected get tooltipPosition(): string {
    switch (this.tooltip()) {
      case 'bottom':       return 'top-full left-1/2 -translate-x-1/2 mt-2';
      case 'bottom-start': return 'top-full left-0 mt-2';
      case 'bottom-end':   return 'top-full right-0 mt-2';
      case 'left':         return 'right-full top-1/2 -translate-y-1/2 mr-2';
      case 'left-start':   return 'right-full top-0 mr-2';
      case 'left-end':     return 'right-full bottom-0 mr-2';
      case 'right':        return 'left-full top-1/2 -translate-y-1/2 ml-2';
      case 'right-start':  return 'left-full top-0 ml-2';
      case 'right-end':    return 'left-full bottom-0 ml-2';
      case 'top-start':    return 'bottom-full left-0 mb-2';
      case 'top-end':      return 'bottom-full right-0 mb-2';
      default:             return 'bottom-full left-1/2 -translate-x-1/2 mb-2';
    }
  }

  /**
   * Fixed-position style for the tooltip. Without `size` it returns a hidden probe frame to be
   * measured; with the measured `size` it returns the final coordinates, flipped to the opposite
   * side when the requested one lacks room and clamped inside the viewport.
   */
  protected computeFixedStyle(rect: DOMRect, size?: { width: number; height: number }): Record<string, string> {
    const base: Record<string, string> = { position: 'fixed', zIndex: '9999' };
    if (!size) return { ...base, top: '0px', left: '0px', visibility: 'hidden' };

    const { width: w, height: h } = size;
    const vw = document.documentElement.clientWidth;
    const vh = document.documentElement.clientHeight;
    const gap = this.gap;
    let side = this.side;

    const room = { top: rect.top, bottom: vh - rect.bottom, left: rect.left, right: vw - rect.right };
    const need = (side === 'top' || side === 'bottom' ? h : w) + gap + VIEWPORT_MARGIN;
    if (room[side] < need && room[OPPOSITE[side]] >= need) side = OPPOSITE[side];
    this.placedSide = side;

    let top: number;
    let left: number;
    if (side === 'top' || side === 'bottom') {
      top = side === 'top' ? rect.top - gap - h : rect.bottom + gap;
      left = this.align === 'start' ? rect.left : this.align === 'end' ? rect.right - w : rect.left + rect.width / 2 - w / 2;
    } else {
      left = side === 'left' ? rect.left - gap - w : rect.right + gap;
      top = this.align === 'start' ? rect.top : this.align === 'end' ? rect.bottom - h : rect.top + rect.height / 2 - h / 2;
    }
    left = Math.max(VIEWPORT_MARGIN, Math.min(left, vw - w - VIEWPORT_MARGIN));
    top = Math.max(VIEWPORT_MARGIN, Math.min(top, vh - h - VIEWPORT_MARGIN));
    return { ...base, top: `${top}px`, left: `${left}px` };
  }
}
