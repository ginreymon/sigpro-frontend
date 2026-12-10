import { Component, EventEmitter, forwardRef, Input, Output, input } from '@angular/core';
import { FormsModule, NG_VALUE_ACCESSOR } from '@angular/forms';
import { BaseControlValueAccessor } from '../../../common/classes/base-control-value-accessor';

@Component({
  selector: 'app-ui-select',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './ui-select.html',
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => UiSelect),
      multi: true,
    },
  ],
})
export class UiSelect extends BaseControlValueAccessor<any> {
  protected _items: any[] = [];

  @Input() set items(arr: any[]) {
    this._items = arr;
  }

  readonly key = input<string | null>(null);
  readonly keyValue = input<string | null>(null);
  readonly showDefaultOption = input<boolean>(false);

  override value: string | number | null = null;

  @Output() onSelect = new EventEmitter<{ index: number; value: any }>();

  get items() {
    const key = this.key();
    if (this.keyValue() && key) {
      return this._items.map((item) => item[this.keyValue()!]);
    }
    if (key) {
      return this._items.map((item) => item[this.key()!]);
    }
    return this._items;
  }

  changeHandle(value: string | number | null) {
    this.value = value;
    const index = this.items.findIndex((i) => i == value);
    this.onChange(value);
    this.onTouched();
    this.onSelect.emit({ index, value: this._items[index] });
  }
}
