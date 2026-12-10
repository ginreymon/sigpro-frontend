import { Injectable, signal } from '@angular/core';
import { IDialogService } from '../../common/interfaces/idialog-service';

@Injectable({
  providedIn: 'root',
})
export class DialogService implements IDialogService {

  title: string | null = null;
  message: string | null = null;
  iconName: string | null = null;
  acceptLabel: string | null = null;
  confirmCallback: (() => void) | null = null;

  private readonly _modalVisible = signal(false);
  readonly modalVisible = this._modalVisible.asReadonly();

  private readonly _sideModalVisible = signal(false);
  readonly sideModalVisible = this._sideModalVisible.asReadonly();

  private readonly _confirmVisible = signal(false);
  readonly confirmVisible = this._confirmVisible.asReadonly();

  private readonly _toastVisible = signal(false);
  readonly toastVisible = this._toastVisible.asReadonly();

  // Pending auto-close of the current toast; cleared whenever a toast closes so an old timer can never close a newer one.
  private toastTimer: ReturnType<typeof setTimeout> | null = null;

  openModal(title?: string, acceptLabel?: string, confirmCallback?: () => void) {
    this.closeAll();
    this.title = title ?? null;
    this.acceptLabel = acceptLabel ?? null;
    this.confirmCallback = confirmCallback ?? null;
    this._modalVisible.set(true);
    this._sideModalVisible.set(false);
  }

  openSideModal(title?: string, acceptLabel?: string) {
    this.closeAll();
    this.title = title ?? null;
    this.acceptLabel = acceptLabel ?? null;
    this._sideModalVisible.set(true);
    this._modalVisible.set(false);
  }

  openConfirm(title: string, message: string, acceptLabel?: string, confirmCallback?: () => void) {
    this.closeAll();
    this.title = title;
    this.message = message;
    this.acceptLabel = acceptLabel ?? null;
    this.confirmCallback = confirmCallback ?? null;
    this._confirmVisible.set(true);
  }

  // Optional unsaved-changes check set by the page that owns the open form modal.
  // ModalBase.close() asks it before discarding; null = close without asking.
  dirtyCheck: (() => boolean) | null = null;

  openToast(title: string, message: string, iconName?: string, duration?: number) {
    this.closeAll();
    this.title = title;
    this.message = message;
    this.iconName = iconName ?? '';
    this._toastVisible.set(true);
    const seconds = duration ?? 5000;
    this.toastTimer = setTimeout(() => {
      this.closeToast();
    }, seconds);
  }

  private closeAll() {
    this.closeConfirm();
    this.closeModal();
    this.closeToast();
  }

  closeModal() {
    this._modalVisible.set(false);
    this._sideModalVisible.set(false);
    this._toastVisible.set(false);
    this.title = null;
    this.message = null;
    this.acceptLabel = null;
  }

  closeConfirm() {
    this._confirmVisible.set(false);
    this.title = null;
    this.message = null;
    this.confirmCallback = null;
    this.acceptLabel = null;
  }

  closeToast() {
    if (this.toastTimer) {
      clearTimeout(this.toastTimer);
      this.toastTimer = null;
    }
    this.title = null;
    this.message = null;
    this.iconName = null;
    this._toastVisible.set(false);
  }
}
