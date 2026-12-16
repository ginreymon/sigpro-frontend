import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

/** Grip button to reorder a list item by pointer drag or with the arrow keys; it only emits the raw events. */
@Component({
  selector: 'app-ui-drag-handle',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'shrink-0' },
  template: `
    <button
      type="button"
      class="flex h-11 w-11 touch-none select-none items-center justify-center rounded-lg text-slate-500 outline-none transition-colors duration-200 hover:bg-brand-50 hover:text-brand-700 focus-visible:ring-2 focus-visible:ring-brand-200 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent"
      [class.cursor-grab]="enabled()"
      [class.cursor-grabbing]="dragging()"
      [disabled]="!enabled()"
      [attr.aria-label]="label()"
      [title]="enabled() ? title() : disabledTitle()"
      (pointerdown)="handleDown.emit($event)"
      (pointermove)="handleMove.emit($event)"
      (pointerup)="handleUp.emit($event)"
      (pointercancel)="handleUp.emit($event)"
      (keydown)="handleKey.emit($event)">
      <svg viewBox="0 0 20 20" class="h-5 w-5" fill="currentColor" aria-hidden="true">
        <circle cx="7" cy="5" r="1.5" /><circle cx="13" cy="5" r="1.5" />
        <circle cx="7" cy="10" r="1.5" /><circle cx="13" cy="10" r="1.5" />
        <circle cx="7" cy="15" r="1.5" /><circle cx="13" cy="15" r="1.5" />
      </svg>
    </button>
  `,
})
export class UiDragHandle {
  readonly enabled = input(true);
  readonly dragging = input(false);
  readonly label = input.required<string>();
  readonly title = input('Arrastrar para reordenar');
  readonly disabledTitle = input('Limpia la búsqueda para reordenar');

  readonly handleDown = output<PointerEvent>();
  readonly handleMove = output<PointerEvent>();
  readonly handleUp = output<PointerEvent>();
  readonly handleKey = output<KeyboardEvent>();
}
