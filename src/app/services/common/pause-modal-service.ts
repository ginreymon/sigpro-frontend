import { Injectable, signal } from '@angular/core';

@Injectable({
  providedIn: 'root',
})
export class PauseModalService {
  private readonly _visible = signal(false);
  private readonly _activeActivityId = signal<number | null>(null);

  readonly visible = this._visible.asReadonly();
  readonly activeActivityId = this._activeActivityId.asReadonly();

  open(activityId?: number | null) {
    this._activeActivityId.set(activityId ?? null);
    this._visible.set(true);
  }

  close() {
    this._visible.set(false);
  }
}
