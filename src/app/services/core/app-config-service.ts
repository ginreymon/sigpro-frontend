import { Injectable } from '@angular/core';
import { Observable, of, shareReplay, tap, catchError, map } from 'rxjs';
import { AppSettingService } from './app-setting-service';
import { AppSettingKey } from './app-setting-keys';
import { AppSettingTypedValue } from '../../models/core/app-setting';

@Injectable({ providedIn: 'root' })
export class AppConfigService {
  private settings = new Map<string, AppSettingTypedValue>();
  private load$: Observable<void> | null = null;

  constructor(private appSettingService: AppSettingService) { }

  load(): Observable<void> {
    if (!this.load$) {
      this.load$ = this.appSettingService
        .getAllKeyedValues()
        .pipe(
          tap((items) => items.forEach((s) => s.key && this.settings.set(s.key, s.typed_value))),
          map(() => void 0),
          catchError(() => of(void 0)),
          shareReplay(1),
        );
    }
    return this.load$;
  }

  reload(): void {
    this.load$ = null;
    this.settings.clear();
    this.load().subscribe();
  }

  get(key: AppSettingKey): AppSettingTypedValue | undefined {
    return this.settings.get(key);
  }

  getNumber(key: AppSettingKey, defaultValue = 0): number {
    const val = this.settings.get(key);
    return typeof val === 'number' ? val : defaultValue;
  }

  /** True only for a BOOLEAN setting whose value is true; missing/other types -> false. */
  getBoolean(key: AppSettingKey): boolean {
    return this.settings.get(key) === true;
  }

  get lowEfficiencyLimit(): number {
    return this.getNumber(AppSettingKey.LOW_EFFICIENCY, 0);
  }

  get highEfficiencyLimit(): number {
    return this.getNumber(AppSettingKey.HIGH_EFFICIENCY, 100);
  }

  get balanceEndExtraHours(): number {
    return this.getNumber(AppSettingKey.GRACE_HOURS, 8);
  }

  get showShiftHourlyComponent(): boolean {
    return this.getBoolean(AppSettingKey.SHOW_HOURLY);
  }

  get shiftHourlyWindowSeconds(): number {
    return this.getNumber(AppSettingKey.SHIFT_HOURLY_WINDOW, 5) * 60;
  }

  get shiftHourlyKeepOpenOnRegister(): boolean {
    return this.getBoolean(AppSettingKey.HOURLY_KEEP_OPEN);
  }

  // false: TEP time from the base quantity; true: from the recorded time of the operation.
  get tepTimeUsesRecordedTime(): boolean {
    return this.getBoolean(AppSettingKey.TEP_TIME_CALCULATION_MODE);
  }

  // true: orders are shown/processable regardless of ERP status, audit or completion.
  // Missing setting -> false (current behavior).
  get showAllProductionOrders(): boolean {
    return this.getBoolean(AppSettingKey.SHOW_ALL_PRODUCTION_ORDERS);
  }

  get stampingCalibrationWindowSeconds(): number {
    return this.getNumber(AppSettingKey.STAMPING_CALIBRATION_WINDOW, 15) * 60;
  }
}
