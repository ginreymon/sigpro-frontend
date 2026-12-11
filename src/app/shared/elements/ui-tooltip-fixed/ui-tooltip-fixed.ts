import { ChangeDetectorRef, Component, ElementRef, OnDestroy, inject, viewChild } from '@angular/core';
import { TooltipBase } from '../ui-tooltip/tooltip-base';

let nextTooltipId = 0;

@Component({
  selector: 'app-ui-tooltip-fixed',
  standalone: true,
  imports: [],
  templateUrl: './ui-tooltip-fixed.html',
})
export class UiTooltipFixed extends TooltipBase implements OnDestroy {
  /** Unique id so the trigger can reference the tooltip via aria-describedby. */
  protected readonly tipId = `ui-tooltip-${nextTooltipId++}`;
  protected fixedStyle: Record<string, string> = {};
  protected visible = false;

  private readonly tip = viewChild<ElementRef<HTMLElement>>('tip');
  private readonly cdr = inject(ChangeDetectorRef);
  private trigger: HTMLElement | null = null;
  private readonly reposition = () => this.place();

  protected onEnter(event: Event): void {
    this.trigger = event.currentTarget as HTMLElement;
    this.placedSide = null;
    this.visible = true;
    // Render a hidden probe first so the tooltip can be measured before it is shown.
    this.fixedStyle = this.computeFixedStyle(this.trigger.getBoundingClientRect());
    this.cdr.detectChanges();
    this.place();
    // Capture phase so scrolling any ancestor container also repositions it.
    window.addEventListener('scroll', this.reposition, true);
    window.addEventListener('resize', this.reposition);
  }

  protected onLeave(): void {
    this.visible = false;
    this.trigger = null;
    this.stopListening();
  }

  ngOnDestroy(): void {
    this.stopListening();
  }

  private place(): void {
    const el = this.tip()?.nativeElement;
    if (!this.trigger || !el) return;
    const { width, height } = el.getBoundingClientRect();
    this.fixedStyle = this.computeFixedStyle(this.trigger.getBoundingClientRect(), { width, height });
    this.cdr.detectChanges();
  }

  private stopListening(): void {
    window.removeEventListener('scroll', this.reposition, true);
    window.removeEventListener('resize', this.reposition);
  }
}
