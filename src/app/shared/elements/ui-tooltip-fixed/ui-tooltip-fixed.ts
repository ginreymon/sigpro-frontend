import { Component } from '@angular/core';
import { TooltipBase } from '../ui-tooltip/tooltip-base';

let nextTooltipId = 0;

@Component({
  selector: 'app-ui-tooltip-fixed',
  standalone: true,
  imports: [],
  templateUrl: './ui-tooltip-fixed.html',
})
export class UiTooltipFixed extends TooltipBase {
  /** Unique id so the trigger can reference the tooltip via aria-describedby. */
  protected readonly tipId = `ui-tooltip-${nextTooltipId++}`;
  protected fixedStyle: Record<string, string> = {};
  protected visible = false;

  protected onEnter(event: Event): void {
    const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
    this.fixedStyle = this.computeFixedStyle(rect);
    this.visible = true;
  }

  protected onLeave(): void {
    this.visible = false;
  }
}
