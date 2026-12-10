import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

/**
 * Responsive card grid with the shared loading skeleton, empty message and error/retry states.
 * Projected content is rendered as the grid items when there is nothing else to show.
 */
@Component({
  selector: 'app-card-grid-state',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (loading()) {
      <div class="grid gap-4" style="grid-template-columns: repeat(auto-fill, minmax(280px, 1fr))" role="status" [attr.aria-label]="loadingLabel()">
        @for (n of skeletons; track n) {
          <div class="h-56 skeleton rounded-xl"></div>
        }
      </div>
    } @else if (failed()) {
      <div class="flex flex-col items-center gap-2 py-12 text-sm text-slate-600">
        <p>{{ failedMessage() }}</p>
        <button title="Reintentar la carga" type="button" class="rounded font-medium text-brand-700 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-brand-200" (click)="retry.emit()">Reintentar</button>
      </div>
    } @else if (empty()) {
      <p class="py-12 text-center text-sm text-slate-500" aria-live="polite">{{ emptyMessage() }}</p>
    } @else {
      <div class="grid gap-4" style="grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); grid-auto-rows: 1fr" [attr.role]="list() ? 'list' : null">
        <ng-content></ng-content>
      </div>
    }
  `,
})
export class CardGridState {
  readonly loading = input(false);
  readonly failed = input(false);
  readonly empty = input(false);
  readonly emptyMessage = input('Sin resultados');
  readonly failedMessage = input('No se pudo cargar la información.');
  readonly loadingLabel = input('Cargando');
  /** Set when the projected items are `role="listitem"` elements. */
  readonly list = input(false);
  readonly retry = output<void>();

  protected readonly skeletons = [1, 2, 3];
}
