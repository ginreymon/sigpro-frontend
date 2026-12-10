import { Injectable, computed, signal } from '@angular/core';

@Injectable({
  providedIn: 'root',
})
export class WorkSpaceLoaderService {
  private readonly _activeRequests = signal(0);
  readonly isLoading = computed(() => this._activeRequests() > 0);

  start() {
    this._activeRequests.update((n) => n + 1);
  }

  end() {
    this._activeRequests.update((n) => Math.max(0, n - 1));
  }
}
