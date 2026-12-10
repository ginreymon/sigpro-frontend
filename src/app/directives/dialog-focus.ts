import { Directive, ElementRef, EventEmitter, HostListener, Input, OnChanges, OnDestroy, Output, SimpleChanges, inject } from '@angular/core';

const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

/**
 * Dialog focus management: moves focus into the dialog when it opens, keeps Tab inside,
 * emits `escape` on Esc and returns focus to the previous element when it closes.
 */
@Directive({ selector: '[appDialogFocus]', standalone: true })
export class DialogFocus implements OnChanges, OnDestroy {
  private host = inject<ElementRef<HTMLElement>>(ElementRef);
  private previous: HTMLElement | null = null;

  @Input('appDialogFocus') enabled: boolean | '' = true;
  @Output() escape = new EventEmitter<void>();

  private get active(): boolean {
    return this.enabled !== false;
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (!changes['enabled']) return;
    if (this.active) this.activate();
    else this.release();
  }

  ngOnDestroy(): void {
    this.release();
  }

  @HostListener('keydown', ['$event'])
  onKeydown(event: KeyboardEvent): void {
    if (!this.active) return;
    if (event.key === 'Escape') {
      event.stopPropagation();
      this.escape.emit();
      return;
    }
    if (event.key !== 'Tab') return;
    const items = this.focusables();
    if (!items.length) {
      event.preventDefault();
      return;
    }
    const first = items[0];
    const last = items[items.length - 1];
    const current = document.activeElement;
    if (event.shiftKey && (current === first || !this.host.nativeElement.contains(current))) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && (current === last || !this.host.nativeElement.contains(current))) {
      event.preventDefault();
      first.focus();
    }
  }

  private focusables(): HTMLElement[] {
    return Array.from(this.host.nativeElement.querySelectorAll<HTMLElement>(FOCUSABLE))
      .filter((el) => el.getClientRects().length > 0);
  }

  private activate(): void {
    this.previous ??= document.activeElement as HTMLElement | null;
    // Wait for the dialog to render before moving focus.
    setTimeout(() => {
      if (!this.active) return;
      const target = this.focusables().find((el) => !el.closest('[data-dialog-close]')) ?? this.focusables()[0];
      if (target) target.focus();
      else { this.host.nativeElement.tabIndex = -1; this.host.nativeElement.focus(); }
    });
  }

  private release(): void {
    this.previous?.focus?.();
    this.previous = null;
  }
}
