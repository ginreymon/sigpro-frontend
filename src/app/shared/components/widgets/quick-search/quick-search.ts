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
const FAVORITES_KEY = 'sigpro.quickSearch.favorites';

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
  readonly favoriteUrls = signal<string[]>(this.loadList(FAVORITES_KEY));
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
      const favorites = this.favoriteUrls();
      const urls = [...favorites, ...this.recentUrls().filter((u) => !favorites.includes(u))];
      return urls.map((u) => byUrl.get(u)).filter((i): i is QuickSearchItem => !!i);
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

  isFavorite(item: QuickSearchItem): boolean {
    return this.favoriteUrls().includes(item.url);
  }

  toggleFavorite(item: QuickSearchItem, event: Event): void {
    event.stopPropagation();
    const next = this.isFavorite(item)
      ? this.favoriteUrls().filter((u) => u !== item.url)
      : [...this.favoriteUrls(), item.url];
    this.favoriteUrls.set(next);
    this.saveList(FAVORITES_KEY, next);
  }

  go(item: QuickSearchItem): void {
    const recent = [item.url, ...this.recentUrls().filter((u) => u !== item.url)].slice(0, RECENT_MAX);
    this.recentUrls.set(recent);
    this.saveList(RECENT_KEY, recent);
    this.close();
    this.router.navigateByUrl(item.url);
  }

  private saveList(key: string, value: string[]): void {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Storage unavailable (private mode): the palette still works without persistence.
    }
  }

  private loadRecent(): string[] {
    return this.loadList(RECENT_KEY);
  }

  private loadList(key: string): string[] {
    try {
      const parsed = JSON.parse(localStorage.getItem(key) ?? '[]');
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
