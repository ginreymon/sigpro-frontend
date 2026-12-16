import {
  AfterViewInit,
  Component,
  ElementRef,
  EventEmitter,
  HostListener,
  Input,
  OnDestroy,
  Output,
  Renderer2,
  ViewChild,
  computed,
  forwardRef,
  inject,
  signal,
  input
} from '@angular/core';
import { NG_VALUE_ACCESSOR } from '@angular/forms';
import { BaseControlValueAccessor } from '../../../common/classes/base-control-value-accessor';

const DROPDOWN_MAX_HEIGHT = 224; // px, matches max-h-56
const OFFSET = 4;

@Component({
  selector: 'app-ui-combobox',
  standalone: true,
  templateUrl: './ui-combobox.html',
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => UiCombobox),
      multi: true,
    },
  ],
})
export class UiCombobox extends BaseControlValueAccessor<any> implements AfterViewInit, OnDestroy {
  private elementRef = inject(ElementRef<HTMLElement>);
  private renderer = inject(Renderer2);

  @ViewChild('dropdown') private dropdownRef!: ElementRef<HTMLUListElement>;

  // Signal so that `filteredItems` recomputes when the list arrives after the first render.
  private readonly itemsSignal = signal<any[]>([]);

  protected get _items(): any[] {
    return this.itemsSignal();
  }

  @Input() set items(arr: any[]) {
    this.itemsSignal.set(arr ?? []);
    this.syncDisplay();
  }

  /** Optional secondary field shown under the label; it is also matched by the search text. */
  @Input() descriptionKey: string | null = null;
  /** Shows a loading row instead of the list. */
  @Input() loading = false;
  /** Error message shown instead of the list (e.g. the items request failed). */
  @Input() error: string | null = null;
  @Input() emptyText = 'Sin resultados';

  @Input() key: string | null = null;
  readonly keyValue = input<string | null>(null);

  override value: string | number | null = null;

  @Output() onSelect = new EventEmitter<{ index: number; value: any }>();

  searchText = signal('');
  isOpen = signal(false);
  // Arranca readonly hasta el primer focus real del usuario — evita que Chrome
  // autorellene el campo con la cuenta de la sesión activa antes de que se use.
  focused = signal(false);
  activeIndex = signal(0);
  style = signal<Record<string, string>>({});

  // Scrolling the list itself must not close it; only scrolling anything else does.
  private readonly scrollHandler = (event: Event): void => {
    if (this.dropdownRef?.nativeElement.contains(event.target as Node)) return;
    this.reposition();
  };
  // Mobile: the virtual keyboard resizes the viewport and scrolls the page on focus,
  // so these must follow the input instead of closing the panel.
  private readonly resizeHandler = (): void => this.reposition();

  private label(item: any): string {
    return this.key ? item[this.key] : item;
  }

  private itemValue(item: any): any {
    const keyValue = this.keyValue();
    return keyValue ? item[keyValue] : item;
  }

  filteredItems = computed(() => {
    // No selectable options while loading or after a failed request.
    if (this.loading || this.error) return [];
    const text = this.searchText().trim().toLowerCase();
    if (!text) return this._items;
    return this._items.filter((item) =>
      [this.label(item), this.description(item)].some((v) => v != null && v.toString().toLowerCase().includes(text)),
    );
  });

  protected description(item: any): string | null {
    return this.descriptionKey ? (item?.[this.descriptionKey] ?? null) : null;
  }

  protected optionId(index: number): string | null {
    return this.id ? `${this.id}-option-${index}` : null;
  }

  protected listboxId(): string | null {
    return this.id ? `${this.id}-listbox` : null;
  }

  protected isSelected(item: any): boolean {
    return this.value != null && this.itemValue(item) == this.value;
  }

  override writeValue(value: any): void {
    this.value = value;
    this.syncDisplay();
  }

  private syncDisplay(): void {
    if (this.isOpen()) return;
    const item = this._items.find((i) => this.itemValue(i) == this.value);
    this.searchText.set(item ? this.label(item) : '');
  }

  ngAfterViewInit(): void {
    this.renderer.appendChild(document.body, this.dropdownRef.nativeElement);
  }

  ngOnDestroy(): void {
    this.removeCloseListeners();
    this.dropdownRef?.nativeElement.remove();
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    const target = event.target as Node;
    if (
      this.isOpen() &&
      !this.elementRef.nativeElement.contains(target) &&
      !this.dropdownRef?.nativeElement.contains(target)
    ) {
      this.close();
    }
  }

  private removeCloseListeners(): void {
    document.removeEventListener('scroll', this.scrollHandler, true);
    window.removeEventListener('resize', this.resizeHandler);
  }

  /** Keeps the panel anchored to the input; closes it if the input scrolled out of view. */
  private reposition(): void {
    if (!this.isOpen()) return;
    const rect = this.elementRef.nativeElement.getBoundingClientRect();
    if (rect.bottom < 0 || rect.top > window.innerHeight) {
      this.close();
      return;
    }
    this.setPosition(rect);
  }

  private setPosition(rect: DOMRect): void {
    const style: Record<string, string> = {
      position: 'fixed',
      left: `${rect.left}px`,
      width: `${rect.width}px`,
      zIndex: '9999',
    };

    if (rect.bottom + OFFSET + DROPDOWN_MAX_HEIGHT <= window.innerHeight) {
      style['top'] = `${rect.bottom + OFFSET}px`;
    } else {
      style['bottom'] = `${window.innerHeight - rect.top + OFFSET}px`;
    }

    this.style.set(style);
  }

  private open(): void {
    if (this.disabled) return;
    const wasOpen = this.isOpen();
    this.setPosition(this.elementRef.nativeElement.getBoundingClientRect());
    this.isOpen.set(true);
    document.addEventListener('scroll', this.scrollHandler, true);
    window.addEventListener('resize', this.resizeHandler);

    // Native-select behavior: start on the selected option when first opening.
    if (!wasOpen) {
      const selected = this.filteredItems().findIndex((i) => this.isSelected(i));
      this.activeIndex.set(selected < 0 ? 0 : selected);
      if (selected > 0) this.scrollActiveIntoView();
    }
  }

  /** Re-opens on click when the input is still focused (after Escape or a selection). */
  onClick(): void {
    if (!this.isOpen()) this.open();
  }

  onInputChange(text: string): void {
    this.searchText.set(text);
    this.open();
    this.activeIndex.set(0);
  }

  onFocus(): void {
    this.open();
  }

  onKeyDown(event: KeyboardEvent): void {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (!this.isOpen()) {
        this.open();
        return;
      }
      const max = this.filteredItems().length - 1;
      this.activeIndex.set(Math.min(this.activeIndex() + 1, max < 0 ? 0 : max));
      this.scrollActiveIntoView();
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (!this.isOpen()) {
        this.open();
        return;
      }
      this.activeIndex.set(Math.max(this.activeIndex() - 1, 0));
      this.scrollActiveIntoView();
    } else if (event.key === 'Home' || event.key === 'End') {
      if (!this.isOpen() || !this.filteredItems().length) return;
      event.preventDefault();
      this.activeIndex.set(event.key === 'Home' ? 0 : this.filteredItems().length - 1);
      this.scrollActiveIntoView();
    } else if (event.key === 'Enter') {
      // Closed: let Enter behave normally (e.g. submit the form).
      if (!this.isOpen()) return;
      event.preventDefault();
      const item = this.filteredItems()[this.activeIndex()];
      if (item) this.selectItem(item);
    } else if (event.key === 'Escape') {
      if (!this.isOpen()) return;
      event.preventDefault();
      event.stopPropagation(); // do not also close a parent modal
      this.close();
    }
  }

  selectItem(item: any): void {
    const value = this.itemValue(item);
    const index = this._items.indexOf(item);
    this.value = value;
    this.searchText.set(this.label(item));
    this.onChange(value);
    this.onSelect.emit({ index, value: item });
    this.close();
  }

  private scrollActiveIntoView(): void {
    // Wait for the render so the panel is visible and the option rows are up to date.
    requestAnimationFrame(() => {
      const list = this.dropdownRef?.nativeElement;
      const el = list?.querySelector<HTMLElement>(`[data-index="${this.activeIndex()}"]`);
      if (!list || !el) return;
      // Adjust only the list's own scroll; scrollIntoView could also scroll the page or modal.
      if (el.offsetTop < list.scrollTop) list.scrollTop = el.offsetTop;
      else if (el.offsetTop + el.offsetHeight > list.scrollTop + list.clientHeight)
        list.scrollTop = el.offsetTop + el.offsetHeight - list.clientHeight;
    });
  }

  onBlur(): void {
    this.close();
  }

  private close(): void {
    this.isOpen.set(false);
    this.removeCloseListeners();

    if (!this.searchText().trim()) {
      this.clear();
      this.onTouched();
      return;
    }

    const item = this._items.find((i) => this.itemValue(i) == this.value);
    this.searchText.set(item ? this.label(item) : '');
    this.onTouched();
  }

  private clear(): void {
    if (this.value == null) return;
    this.value = null;
    this.onChange(null);
    this.onSelect.emit({ index: -1, value: null });
  }
}
