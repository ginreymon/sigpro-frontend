import { Component, DestroyRef, ElementRef, effect, inject, input, signal, untracked, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { debounceTime, distinctUntilChanged, Subject, Subscription } from 'rxjs';
import { UiIcon } from '../../../shared/elements/ui-icon/ui-icon';
import { OrderHeader } from '../../../shared/components/production/cards/order-header/order-header';
import { SatelliteOrder, SatelliteOrderService } from '../../../services/satellite/satellite-order-service';

@Component({
  selector: 'app-satellite-order-list',
  imports: [OrderHeader, UiIcon],
  templateUrl: './satellite-order-list.html',
})
export class SatelliteOrderList {
  private service = inject(SatelliteOrderService);

  satelliteId = input.required<number>();

  readonly items = signal<SatelliteOrder[]>([]);
  readonly loading = signal(false);
  readonly hasMore = signal(true);
  readonly failed = signal(false);
  readonly total = signal(0);
  readonly text = signal(''); // what the user typed
  readonly search = signal(''); // debounced value that drives the request

  private typed$ = new Subject<string>();

  private sentinel = viewChild.required<ElementRef<HTMLElement>>('sentinel');
  private page = 0;
  private seen = new Set<string>();
  private sub?: Subscription;
  private observer?: IntersectionObserver;

  constructor() {
    this.typed$
      .pipe(debounceTime(300), distinctUntilChanged(), takeUntilDestroyed())
      .subscribe((value) => this.search.set(value.trim()));

    // New satellite or new search: drop any in-flight request and start from page 1.
    effect(() => {
      this.satelliteId();
      this.search();
      untracked(() => this.reset());
    });

    // Observe the sentinel against the nearest scrollable ancestor (panel-layout content).
    effect(() => {
      const el = this.sentinel().nativeElement;
      this.observer?.disconnect();
      this.observer = new IntersectionObserver(
        (entries) => entries.some((e) => e.isIntersecting) && this.loadNext(),
        { root: el.closest<HTMLElement>('.overflow-y-auto'), rootMargin: '0px 0px 240px 0px' },
      );
      this.observer.observe(el);
    });

    inject(DestroyRef).onDestroy(() => {
      this.sub?.unsubscribe();
      this.observer?.disconnect();
    });
  }

  loadNext(): void {
    if (this.loading() || !this.hasMore()) return;
    this.loading.set(true);
    this.failed.set(false);

    this.sub = this.service.getOrders(this.satelliteId(), this.page + 1, this.search()).subscribe({
      next: (res) => {
        this.page = res.page;
        const fresh = res.results.filter((r) => !this.seen.has(r.order.documentId));
        fresh.forEach((r) => this.seen.add(r.order.documentId));
        this.items.update((list) => [...list, ...fresh]);
        this.total.set(res.total);
        this.hasMore.set(res.hasMore);
        this.loading.set(false);
        this.recheck();
      },
      error: () => {
        this.failed.set(true);
        this.loading.set(false);
      },
    });
  }

  onType(value: string): void {
    this.text.set(value);
    this.typed$.next(value);
  }

  clear(): void {
    this.text.set('');
    this.typed$.next('');
    this.search.set('');
  }

  private reset(): void {
    this.sub?.unsubscribe();
    this.items.set([]);
    this.total.set(0);
    this.seen.clear();
    this.page = 0;
    this.hasMore.set(true);
    this.loading.set(false);
    this.failed.set(false);
    this.loadNext();
  }

  // Re-observe so a sentinel that is still visible after a batch triggers the next one.
  private recheck(): void {
    const el = this.sentinel().nativeElement;
    this.observer?.unobserve(el);
    this.observer?.observe(el);
  }
}
