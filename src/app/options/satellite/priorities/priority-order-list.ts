import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, DestroyRef, Injector, afterNextRender, ElementRef, computed, effect, inject, input, output, signal, untracked, viewChild, WritableSignal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Observable, of, Subscription } from 'rxjs';
import { finalize, switchMap, tap } from 'rxjs/operators';
import { LoaderService } from '../../../services/common/loader-service';
import { Searcher } from '../../../shared/components/form-controls/searcher/searcher';
import { UiSendPrioritiesButton } from '../../../shared/elements/ui-send-priorities-button/ui-send-priorities-button';
import { DialogService } from '../../../services/common/dialog-service';
import { SatelliteOrder, SatelliteOrderService, matchesSatelliteOrder } from '../../../services/satellite/satellite-order-service';
import { SatellitePriorityOrder, SatelliteSummary } from '../../../models/satellite/satellite-priorities';
import { ProductionOrder } from '../../../models/production/production-order';
import { ProductionOrdersGrid, SkuPrioritySelection } from '../../../shared/components/production/tables/production-orders-grid/production-orders-grid';
import { PriorityOrderCard } from './priority-order-card';

interface DragState {
  id: string;
  from: number;
  startY: number;
  startScroll: number;
  dy: number;
}

const EDGE = 56; // px from the scroller edge where auto-scroll starts
const SCROLL_STEP = 14;

@Component({
  selector: 'app-priority-order-list',
  imports: [Searcher, PriorityOrderCard, ProductionOrdersGrid, UiSendPrioritiesButton],
  templateUrl: './priority-order-list.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex h-full min-h-0 flex-col' },
  styles: `
    @keyframes panel-in { from { opacity: 0; transform: translateY(-6px); } }
    section[id^='order-panel-'] { animation: panel-in 180ms ease-out; }
    @media (prefers-reduced-motion: reduce) { section[id^='order-panel-'] { animation: none; } }
  `,
})
export class PriorityOrderList {
  private service = inject(SatelliteOrderService);
  private dialog = inject(DialogService);
  private loader = inject(LoaderService);
  private destroyRef = inject(DestroyRef);
  private injector = inject(Injector);

  satellite = input.required<SatelliteSummary>(); // already loaded by the page; its orders seed the sequence
  searchVisible = input(true); // the page collapses the search to give the list more room
  readonly stale = output<void>(); // the backend rejected a save (409): the page must reload the satellite
  private version = 0; // draft version of the saved sequence, sent back on save (optimistic lock)
  private satelliteId = computed(() => this.satellite().public_id); // external UUID

  readonly orders = signal<SatelliteOrder[]>([]); // full priority sequence, index 0 = priority 1
  readonly saving = signal(false);
  readonly search = signal('');
  readonly drag = signal<DragState | null>(null);
  readonly overIndex = signal<number | null>(null); // insertion slot in the full list (0..length)
  readonly announcement = signal('');

  private dragId = computed(() => this.drag()?.id ?? null); // stable while the pointer moves
  private dragFrom = computed(() => this.drag()?.from ?? -1);

  // Priority each card will have if dropped at the current slot; equals the saved ranks when idle.
  readonly rankOf = computed(() => {
    const ids = this.orders().map((o) => o.documentId);
    const id = this.dragId();
    const over = this.overIndex();
    if (id !== null && over !== null) {
      const from = this.dragFrom();
      const to = over > from ? over - 1 : over;
      ids.splice(from, 1);
      ids.splice(to, 0, id);
    }
    return new Map(ids.map((docId, i) => [docId, i + 1]));
  });
  readonly visible = computed(() => {
    const q = this.search();
    return q ? this.orders().filter((o) => matchesSatelliteOrder(o, q)) : this.orders();
  });
  // Reordering a filtered view would hide the real sequence, so it is only allowed on the full list.
  readonly canDrag = computed(() => !this.search() && !this.saving());

  private list = viewChild<ElementRef<HTMLElement>>('list');
  private scrollBox = viewChild<ElementRef<HTMLElement>>('scroller'); // the only scrollable area of the view
  private saveSub?: Subscription;
  private lastY = 0;
  private rafId = 0;

  constructor() {
    effect(() => {
      const { priority_version, production_orders } = this.satellite();
      untracked(() => this.reset(priority_version, production_orders));
    });
    inject(DestroyRef).onDestroy(() => {
      this.saveSub?.unsubscribe();
      this.sendSub?.unsubscribe();
      this.detailSubs.forEach((s) => s.unsubscribe());
      cancelAnimationFrame(this.rafId);
    });
  }

  private reset(version: number, apiOrders: SatellitePriorityOrder[]): void {
    this.version = version;
    this.orders.set(this.service.sequence(apiOrders));
    this.search.set('');
    this.resetAccordion();
  }

  onSearch(value: string): void {
    this.search.set(value.trim());
  }

  indicator(index: number): 'top' | 'bottom' | null {
    const d = this.drag();
    const over = this.overIndex();
    if (!d || over === null || over === d.from || over === d.from + 1) return null; // dropping here changes nothing
    if (over === index) return 'top';
    if (over === this.orders().length && index === this.orders().length - 1) return 'bottom';
    return null;
  }

  offsetOf(id: string): number {
    const d = this.drag();
    return d?.id === id ? d.dy : 0;
  }

  // ---- pointer drag (works with mouse, pen and touch; no extra dependency) ----
  onDown(e: PointerEvent, id: string): void {
    if (!this.canDrag() || (e.pointerType === 'mouse' && e.button !== 0)) return;
    e.preventDefault();
    this.expandedId.set(null); // an open panel would distort the drag slots
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    const from = this.orders().findIndex((o) => o.documentId === id);
    this.lastY = e.clientY;
    this.drag.set({ id, from, startY: e.clientY, startScroll: this.scroller()?.scrollTop ?? 0, dy: 0 });
    this.overIndex.set(from);
    this.rafId = requestAnimationFrame(() => this.tick());
  }

  onMove(e: PointerEvent): void {
    if (!this.drag()) return;
    this.lastY = e.clientY;
    this.update();
  }

  onUp(e: PointerEvent): void {
    const d = this.drag();
    if (!d) return;
    (e.currentTarget as HTMLElement).releasePointerCapture?.(e.pointerId);
    cancelAnimationFrame(this.rafId);
    const over = e.type === 'pointercancel' ? null : this.overIndex();
    this.drag.set(null);
    this.overIndex.set(null);
    if (over !== null) this.move(d.from, over > d.from ? over - 1 : over);
  }

  onKey(e: KeyboardEvent, id: string): void {
    if (e.key === 'Escape' && this.drag()) {
      cancelAnimationFrame(this.rafId);
      this.drag.set(null); // ranks fall back to the saved sequence
      this.overIndex.set(null);
      return;
    }
    const step = e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0;
    if (!step || !this.canDrag()) return;
    e.preventDefault();
    const from = this.orders().findIndex((o) => o.documentId === id);
    this.move(from, from + step);
  }

  // Keep scrolling while the pointer rests near an edge, and keep the dragged card under the pointer.
  private tick(): void {
    const scroller = this.scroller();
    if (this.drag() && scroller) {
      const rect = scroller.getBoundingClientRect();
      if (this.lastY < rect.top + EDGE) scroller.scrollTop -= SCROLL_STEP;
      else if (this.lastY > rect.bottom - EDGE) scroller.scrollTop += SCROLL_STEP;
      this.update();
      this.rafId = requestAnimationFrame(() => this.tick());
    }
  }

  private update(): void {
    const d = this.drag();
    if (!d) return;
    const scrolled = (this.scroller()?.scrollTop ?? 0) - d.startScroll;
    this.drag.set({ ...d, dy: this.lastY - d.startY + scrolled });

    const items = Array.from(this.list()?.nativeElement.children ?? []) as HTMLElement[];
    let slot = items.length;
    for (let i = 0; i < items.length; i++) {
      const r = items[i].getBoundingClientRect();
      // The dragged card is translated, so measure the others only.
      if (i !== d.from && this.lastY < r.top + r.height / 2) {
        slot = i;
        break;
      }
    }
    this.overIndex.set(slot);
  }

  private scroller(): HTMLElement | null {
    return this.scrollBox()?.nativeElement ?? null;
  }

  // ---- reorder + persist ----
  private move(from: number, to: number): void {
    const previous = this.orders();
    if (from === to || to < 0 || to >= previous.length) return;
    const next = previous.slice();
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);

    this.orders.set(next); // numbers are derived from the index, so they always stay 1..N without gaps
    this.announcement.set(`${moved.documentType} ${moved.documentNumber} movida a la prioridad ${to + 1} de ${next.length}`);
    this.persist(previous, next);
  }

  // Submit the current sequence; success is announced only after the service confirms it.
  readonly sending = signal(false);
  readonly sendResult = signal<'ok' | 'error' | null>(null); // inline feedback in the panel footer
  readonly canSend = computed(() => !this.sending() && !this.saving() && this.orders().length > 0);
  private sendSub?: Subscription;

  // Run by the grid once the user confirms its "Send priorities" dialog (same flow for the toolbar and footer buttons).
  readonly sendConfirmed = (skus?: SkuPrioritySelection): void => this.send(skus);

  // With a SKU selection the sequence is saved first (OP order + SKU ranks of the open card, one transaction), then published.
  send(skus?: SkuPrioritySelection): void {
    if (!this.canSend()) return;
    const opRowid = Number(this.expandedId());
    const withSkus = skus && skus.items.length > 0 && opRowid ? { ...skus, op_rowid: opRowid } : undefined;
    this.sending.set(true);
    this.sendResult.set(null);
    this.loader.showLoader();
    const save$: Observable<unknown> = withSkus
      ? this.service.savePriorities(this.satelliteId(), this.version, this.orders().map((o) => o.documentId), undefined, withSkus)
          .pipe(tap((v) => (this.version = v.priority_version)))
      : of(null);
    this.sendSub = save$
      .pipe(switchMap(() => this.service.sendPriorities(this.satelliteId())), finalize(() => this.loader.hideLoader()))
      .subscribe({
        next: () => {
          this.sending.set(false);
          this.sendResult.set('ok');
          if (withSkus) this.refreshDetail(String(withSkus.op_rowid)); // the cached detail predates the saved SKU selection
          this.dialog.openToast('Prioridades enviadas', 'El orden de prioridades fue enviado al satélite.', 'envelope', 3000);
        },
        error: (err: unknown) => {
          this.sending.set(false);
          this.sendResult.set('error');
          if (err instanceof HttpErrorResponse && err.status === 409) {
            this.dialog.openToast('Prioridades desactualizadas', 'Otro usuario las modificó. Se cargará la última versión.', 'fail');
            this.stale.emit();
            return;
          }
          this.dialog.openToast('No se pudo enviar', 'Revisa tu conexión e intenta de nuevo.', 'fail');
        },
      });
  }

  // Per-order send of supplies: saves the sequence and flags the order's inputs as sent (one backend call).
  // The id stays in the set while the request runs; any in-flight save blocks repeats (double click) and
  // concurrent sends, which would reuse the same draft version.
  readonly suppliesSending = signal<ReadonlySet<string>>(new Set());

  sendSupplies(orderId: string): void {
    const order = this.orders().find((o) => o.documentId === orderId);
    if (!order || order.inputsSent || this.saving() || this.suppliesSending().size > 0) return;
    this.setSuppliesSending(orderId, true);
    this.saving.set(true);
    this.loader.showLoader(); // blocks editing while the PUT runs
    this.service
      .savePriorities(this.satelliteId(), this.version, this.orders().map((o) => o.documentId), orderId)
      .pipe(takeUntilDestroyed(this.destroyRef), finalize(() => this.loader.hideLoader()))
      .subscribe({
        next: (versions) => {
          this.version = versions.priority_version;
          this.orders.update((list) => list.map((o) => (o.documentId === orderId ? { ...o, inputsSent: true, inputsSentAt: new Date().toISOString() } : o)));
          this.setSuppliesSending(orderId, false);
          this.saving.set(false);
          this.dialog.openToast('Insumos enviados', 'Los insumos fueron enviados al satélite.', 'envelope', 3000);
        },
        error: (err: unknown) => {
          this.setSuppliesSending(orderId, false);
          this.saving.set(false);
          if (err instanceof HttpErrorResponse && err.status === 409) {
            this.dialog.openToast('Prioridades desactualizadas', 'Otro usuario las modificó. Se cargará la última versión.', 'fail');
            this.stale.emit();
            return;
          }
          this.dialog.openToast('No se pudo enviar', 'Revisa tu conexión e intenta de nuevo.', 'fail');
        },
      });
  }

  // ---- accordion: one open card, order detail cached per order ----
  readonly expandedId = signal<string | null>(null);
  readonly details = signal<ReadonlyMap<string, ProductionOrder>>(new Map()); // successful loads only
  readonly detailLoading = signal<ReadonlySet<string>>(new Set());
  readonly detailFailed = signal<ReadonlySet<string>>(new Set());
  private detailSubs = new Map<string, Subscription>(); // in-flight request per order: blocks duplicates

  toggle(order: SatelliteOrder): void {
    const id = order.documentId;
    if (this.expandedId() === id) {
      this.expandedId.set(null); // cached data stays for the next open
      return;
    }
    this.sendResult.set(null);
    this.expandedId.set(id);
    if (!this.details().has(id)) this.loadDetail(order);
    afterNextRender(() => this.focusCard(id), { injector: this.injector }); // after the panel renders and the previous one collapses
  }

  // Bring the opened card to the top of the scroller (unless already near it) and move focus to it.
  private focusCard(id: string): void {
    const scroller = this.scroller();
    const item = this.list()?.nativeElement.querySelector<HTMLElement>(`[data-order-id="${CSS.escape(id)}"]`);
    if (!scroller || !item) return;
    const offset = item.getBoundingClientRect().top - scroller.getBoundingClientRect().top;
    if (offset < 0 || offset > scroller.clientHeight / 4) {
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      item.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
    }
    item.querySelector<HTMLElement>('[aria-expanded]')?.focus({ preventScroll: true });
  }

  loadDetail(order: SatelliteOrder): void {
    const id = order.documentId;
    if (this.detailSubs.has(id)) return;
    this.setFlag(this.detailLoading, id, true);
    this.setFlag(this.detailFailed, id, false);
    const sub = this.service
      .getOrderDetail(this.satelliteId(), order.documentType, order.documentNumber)
      .subscribe({
        next: (detail) => {
          this.detailSubs.delete(id);
          const loaded = detail as ProductionOrder;
          this.details.update((m) => new Map(m).set(id, loaded));
          // Keep the priority badge in step with the grid: the detail carries the saved selection mode.
          const mode = loaded.selectionMode;
          if (mode !== undefined) this.orders.update((list) => list.map((o) => (o.documentId === id && o.selectionMode !== mode ? { ...o, selectionMode: mode } : o)));
          this.setFlag(this.detailLoading, id, false);
        },
        error: () => {
          this.detailSubs.delete(id);
          this.setFlag(this.detailLoading, id, false);
          this.setFlag(this.detailFailed, id, true);
        },
      });
    this.detailSubs.set(id, sub);
  }

  // Drops the cached detail of an order and reloads it, so the grid shows the saved SKU ranks and selection mode.
  private refreshDetail(id: string): void {
    const order = this.orders().find((o) => o.documentId === id);
    if (!order) return;
    this.details.update((m) => {
      const next = new Map(m);
      next.delete(id);
      return next;
    });
    this.loadDetail(order);
  }

  private resetAccordion(): void {
    this.detailSubs.forEach((s) => s.unsubscribe());
    this.detailSubs.clear();
    this.expandedId.set(null);
    this.details.set(new Map());
    this.detailLoading.set(new Set());
    this.detailFailed.set(new Set());
  }

  private setFlag(target: WritableSignal<ReadonlySet<string>>, id: string, on: boolean): void {
    const next = new Set(target());
    if (on) next.add(id);
    else next.delete(id);
    target.set(next);
  }

  private setSuppliesSending(orderId: string, on: boolean): void {
    const next = new Set(this.suppliesSending());
    if (on) next.add(orderId);
    else next.delete(orderId);
    this.suppliesSending.set(next);
  }

  private persist(previous: SatelliteOrder[], next: SatelliteOrder[]): void {
    this.saveSub?.unsubscribe();
    this.saving.set(true);
    this.loader.showLoader(); // blocks editing while the PUT runs
    this.saveSub = this.service
      .savePriorities(
        this.satelliteId(),
        this.version,
        next.map((o) => o.documentId),
      )
      .pipe(finalize(() => this.loader.hideLoader()))
      .subscribe({
        next: (versions) => {
          this.version = versions.priority_version;
          this.saving.set(false);
          this.dialog.openToast('Prioridades guardadas', 'El nuevo orden quedó registrado.', 'check', 2500);
        },
        error: (err: unknown) => {
          this.orders.set(previous);
          this.saving.set(false);
          if (err instanceof HttpErrorResponse && err.status === 409) {
            this.dialog.openToast('Prioridades desactualizadas', 'Otro usuario las modificó. Se cargará la última versión.', 'fail');
            this.stale.emit();
            return;
          }
          this.dialog.openToast('No se pudo guardar', 'Se restauró el orden anterior. Intenta de nuevo.', 'fail');
        },
      });
  }
}
