import { Component, Input, Output, EventEmitter, signal, OnChanges, SimpleChanges, input } from '@angular/core';

export interface TabItem {
  key: string;
  label: string;
  disabled?: boolean;
  hasError?: boolean;
  icon?: string;
}

@Component({
  selector: 'app-ui-tabs',
  host: { class: 'block min-w-0' },
  templateUrl: './ui-tabs.html',
})
export class UiTabs implements OnChanges {
  readonly tabs = input<TabItem[]>([]);
  readonly initialTab = input<string>();
  // 'underline' — original look, active tab gets a bottom border only.
  // 'raised' — active tab gets a connected/raised card look (border + white bg).
  readonly variant = input<'underline' | 'raised'>('underline');
  @Output() tabChange = new EventEmitter<string>();

  activeTab = signal('');

  @Input() set activeKey(key: string) {
    if (key && key !== this.activeTab()) this.activeTab.set(key);
  }

  ngOnChanges(changes: SimpleChanges) {
    const tabs = this.tabs();
    if (changes['tabs'] && tabs.length && !this.activeTab()) {
      this.activeTab.set(this.initialTab() ?? tabs[0].key);
    }
  }

  setTab(key: string) {
    if (this.tabs().find((tab) => tab.key === key)?.disabled) return;
    this.activeTab.set(key);
    this.tabChange.emit(key);
  }

  // Classes for one tab: shared base, then variant (underline indicator or raised card), then state.
  protected tabClass(tab: TabItem): string {
    const active = this.activeTab() === tab.key;
    const base =
      'relative shrink-0 whitespace-nowrap px-4 py-2.5 text-sm font-medium transition-colors duration-200 cursor-pointer ' +
      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-200 ';

    const color = tab.hasError
      ? 'text-red-500 '
      : active
        ? 'text-brand-400 '
        : 'text-slate-500 hover:text-brand-400 ';

    const state = tab.disabled ? 'opacity-50 cursor-not-allowed pointer-events-none ' : '';

    if (this.variant() === 'raised') {
      const shape = 'rounded-t-md border border-b-0 ';
      return base + color + state + shape + (active ? 'bg-white border-slate-200' : 'border-transparent hover:bg-gray-50');
    }

    // Underline: a bar that grows in from the center under the active tab, drawn with a pseudo-element.
    const bar =
      'rounded-t-md after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:rounded-full ' +
      'after:origin-center after:transition-transform after:duration-200 after:ease-out ';
    const barColor = tab.hasError ? 'after:bg-red-500 ' : 'after:bg-brand-400 ';
    return base + color + state + bar + barColor + (active ? 'after:scale-x-100' : 'after:scale-x-0 hover:bg-gray-50');
  }
}
