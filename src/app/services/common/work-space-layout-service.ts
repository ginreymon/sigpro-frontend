import { Injectable, signal } from '@angular/core';

@Injectable({
  providedIn: 'root',
})
export class WorkSpaceLayoutService {
  private readonly _headerVisible = signal(true);
  readonly headerVisible = this._headerVisible.asReadonly();

  showHeader() {
    this._headerVisible.set(true);
  }

  toggleHeader() {
    this._headerVisible.update((v) => !v);
  }
}
