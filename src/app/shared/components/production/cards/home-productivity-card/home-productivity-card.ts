import { Component, EventEmitter, Input, OnChanges, OnDestroy, Output, inject } from '@angular/core';
import { BadgeIntent, UiBadge } from '../../../../elements/ui-badge/ui-badge';
import { UiIcon } from '../../../../elements/ui-icon/ui-icon';
import { AppConfigService } from '../../../../../services/core/app-config-service';
import { efficiencyTextColor } from '../../../../../common/functions/efficiency-color';

const STATUS_BADGES: Record<string, { intent: BadgeIntent; label: string }> = {
  ACTIVE: { intent: 'active', label: 'Activo' },
  PAUSED: { intent: 'paused', label: 'Pausado' },
};
const INACTIVE_BADGE = { intent: 'inactive' as BadgeIntent, label: 'Inactivo' };
const COUNT_UP_MS = 800;

@Component({
  selector: 'app-home-productivity-card',
  imports: [UiBadge, UiIcon],
  host: { class: 'block' },
  templateUrl: './home-productivity-card.html',
})
export class HomeProductivityCard implements OnChanges, OnDestroy {
  @Input({ required: true }) label!: string;
  @Input() efficiency = 0;
  @Input() status = 'INACTIVE';
  @Input() completed = 0;
  @Input() activeModules?: number;
  /** Reserve the "Módulos" metric even while there is no count yet (keeps the layout stable). */
  @Input() withModules = false;
  @Input() clickable = false;
  /** Data still on its way: render the skeleton instead of default zeros. */
  @Input() loading = false;
  @Output() cardClick = new EventEmitter<void>();

  private appConfig = inject(AppConfigService);

  // Values rendered in the card; they count up from the previous value to the real one.
  shownEfficiency = 0;
  shownCompleted = 0;

  private frameId?: number;

  ngOnChanges(): void {
    this.animateTo(this.efficiency, this.completed);
  }

  ngOnDestroy(): void {
    this.cancelAnimation();
  }

  badgeIntent(): BadgeIntent {
    return (STATUS_BADGES[this.status] ?? INACTIVE_BADGE).intent;
  }

  badgeLabel(): string {
    return (STATUS_BADGES[this.status] ?? INACTIVE_BADGE).label;
  }

  efficiencyColor(): string {
    return efficiencyTextColor(
      this.efficiency,
      this.appConfig.highEfficiencyLimit,
      this.appConfig.lowEfficiencyLimit,
      this.status === 'ACTIVE',
    );
  }

  activeColor(): string {
    return this.status === 'ACTIVE' ? 'text-green-600' : 'text-slate-500';
  }

  get showModules(): boolean {
    return this.withModules || this.activeModules !== undefined;
  }

  onClick(): void {
    if (this.clickable) this.cardClick.emit();
  }

  private animateTo(efficiency: number, completed: number): void {
    this.cancelAnimation();

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const fromEfficiency = this.shownEfficiency;
    const fromCompleted = this.shownCompleted;
    if (reduceMotion || (fromEfficiency === efficiency && fromCompleted === completed)) {
      this.shownEfficiency = efficiency;
      this.shownCompleted = completed;
      return;
    }

    const start = performance.now();
    const step = (now: number) => {
      const progress = Math.min((now - start) / COUNT_UP_MS, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      this.shownEfficiency = fromEfficiency + (efficiency - fromEfficiency) * eased;
      this.shownCompleted = Math.round(fromCompleted + (completed - fromCompleted) * eased);
      this.frameId = progress < 1 ? requestAnimationFrame(step) : undefined;
    };
    this.frameId = requestAnimationFrame(step);
  }

  private cancelAnimation(): void {
    if (this.frameId !== undefined) cancelAnimationFrame(this.frameId);
    this.frameId = undefined;
  }
}
