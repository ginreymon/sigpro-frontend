import { Component, ElementRef, HostListener, computed, inject, signal, viewChild } from '@angular/core';
import { Router } from '@angular/router';
import { Module } from '../../../../models/core/module';
import { MenuService } from '../../../../services/core/menu-service';

interface QuickSearchItem {
  label: string;
  group: string;
  url: string;
}

const RECENT_KEY = 'sigpro.quickSearch.recent';
const RECENT_MAX = 5;

/** Ctrl/Cmd+K palette: jump to any menu option the user can see. Remembers the last visited ones. */
@Component({
  selector: 'app-quick-search',
  imports: [],
  templateUrl: './quick-search.html',
})
export class QuickSearch {
  private router = inject(Router);
  private menuService = inject(MenuService);

  readonly open = signal(false);
  readonly query = signal('');
  readonly active = signal(0);
  private recentUrls = signal<string[]>(this.loadRecent());
  private searchInput = viewChild<ElementRef<HTMLInputElement>>('searchInput');

  /** Only options already visible in the side menu, so permissions are respected. */
  private items = computed<QuickSearchItem[]>(() => {
    const menu = (this.menuService.menu() ?? []) as Module[];
    return menu.flatMap((mod) =>
      (mod.options ?? [])
        .filter((op) => op.visible && op.url)
        .map((op) => ({
          label: this.titleCase(op.name),
          group: this.titleCase(mod.name),
          url: op.url!.includes('/') ? op.url! : `${mod.url}/${op.url}`,
        })),
    );
  });

  readonly results = computed<QuickSearchItem[]>(() => {
    const q = this.normalize(this.query());
    const all = this.items();
    if (!q) {
      const byUrl = new Map(all.map((i) => [i.url, i]));
      return this.recentUrls().map((u) => byUrl.get(u)).filter((i): i is QuickSearchItem => !!i);
    }
    return all.filter((i) => this.normalize(`${i.label} ${i.group}`).includes(q)).slice(0, 20);
  });

  @HostListener('document:keydown', ['$event'])
  onKeydown(event: KeyboardEvent): void {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      this.open() ? this.close() : this.show();
    }
  }

  show(): void {
    this.query.set('');
    this.active.set(0);
    this.open.set(true);
    setTimeout(() => this.searchInput()?.nativeElement.focus());
  }

  close(): void {
    this.open.set(false);
  }

  onInput(value: string): void {
    this.query.set(value);
    this.active.set(0);
  }

  onInputKeydown(event: KeyboardEvent): void {
    const count = this.results().length;
    if (event.key === 'Escape') this.close();
    else if (event.key === 'ArrowDown' && count) {
      event.preventDefault();
      this.active.set((this.active() + 1) % count);
    } else if (event.key === 'ArrowUp' && count) {
      event.preventDefault();
      this.active.set((this.active() - 1 + count) % count);
    } else if (event.key === 'Enter') {
      const item = this.results()[this.active()];
      if (item) this.go(item);
    }
  }

  go(item: QuickSearchItem): void {
    const recent = [item.url, ...this.recentUrls().filter((u) => u !== item.url)].slice(0, RECENT_MAX);
    this.recentUrls.set(recent);
    try {
      localStorage.setItem(RECENT_KEY, JSON.stringify(recent));
    } catch {
      // Storage unavailable (private mode): the palette still works without recents.
    }
    this.close();
    this.router.navigateByUrl(item.url);
  }

  private loadRecent(): string[] {
    try {
      const parsed = JSON.parse(localStorage.getItem(RECENT_KEY) ?? '[]');
      return Array.isArray(parsed) ? parsed.filter((u) => typeof u === 'string') : [];
    } catch {
      return [];
    }
  }

  private normalize(text: string): string {
    return text.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
  }

  private titleCase(text: string): string {
    return text.toLowerCase().replace(/\b\p{L}/gu, (c) => c.toUpperCase());
  }
}
