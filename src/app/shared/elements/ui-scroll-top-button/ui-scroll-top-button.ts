import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, inject, input, signal } from '@angular/core';
import { UiIcon } from '../ui-icon/ui-icon';

/**
 * Floating "back to top" button, bottom right. It shows only after the user has scrolled down and scrolls back
 * the container that actually scrolls: any ancestor of this button (the app scrolls inside `main`, not the window).
 */
@Component({
  selector: 'app-ui-scroll-top-button',
  imports: [UiIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button
      type="button"
      title="Volver arriba"
      aria-label="Volver arriba"
      [tabindex]="visible() ? 0 : -1"
      [attr.aria-hidden]="visible() ? null : true"
      [class]="'fixed bottom-[max(1rem,env(safe-area-inset-bottom))] right-[max(1rem,env(safe-area-inset-right))] z-40 flex h-12 w-12 items-center justify-center rounded-full border border-slate-200 bg-white text-brand-700 shadow-lg outline-none transition duration-200 hover:bg-brand-50 focus-visible:ring-2 focus-visible:ring-brand-200 active:scale-95 motion-reduce:transition-none sm:bottom-6 sm:right-6 ' + (visible() ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-3 opacity-0')"
      (click)="toTop()">
      <app-ui-icon iconName="angleUp" class="h-6 w-6" aria-hidden="true"></app-ui-icon>
    </button>
  `,
})
export class UiScrollTopButton {
  /** Scroll distance in px after which the button appears. */
  readonly threshold = input(300);
  readonly visible = signal(false);

  private host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private scroller: HTMLElement | null = null;

  constructor() {
    // `scroll` does not bubble, so it is listened to in the capture phase to catch any container.
    const onScroll = (e: Event) => {
      const target = e.target === document ? document.documentElement : (e.target as HTMLElement);
      if (!(target instanceof HTMLElement) || !target.contains(this.host)) return;
      this.scroller = target;
      this.visible.set(target.scrollTop > this.threshold());
    };
    document.addEventListener('scroll', onScroll, { capture: true, passive: true });
    inject(DestroyRef).onDestroy(() => document.removeEventListener('scroll', onScroll, { capture: true }));
  }

  toTop(): void {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.scroller?.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
  }
}
