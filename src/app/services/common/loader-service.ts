import { Injectable, signal } from '@angular/core';

@Injectable({
  providedIn: 'root',
})
export class LoaderService {
  private readonly _loaderVisible = signal(false);
  readonly loaderVisible = this._loaderVisible.asReadonly();

  showLoader() {
    this._loaderVisible.set(true);
  }

  hideLoader() {
    this._loaderVisible.set(false);
  }
}
