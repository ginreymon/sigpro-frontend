import { Component, input } from '@angular/core';

export type BadgeIntent = 'default' | 'active' | 'inactive' | 'paused' | 'disabled' | 'warning' | 'danger';

@Component({
  selector: 'app-ui-badge',
  imports: [],
  templateUrl: './ui-badge.html',
  styleUrl: './ui-badge.css',
})
export class UiBadge {
  readonly active = input<boolean>(false);
  readonly activeText = input<string>('Activo');
  readonly inactiveText = input<string>('Inactivo');

  readonly intent = input<BadgeIntent | null>(null);
  readonly label = input<string>('');

  private readonly _intents: Record<BadgeIntent, { badge: string; dot: string }> = {
    default: { badge: 'bg-brand-100 text-brand-700', dot: 'bg-brand-500' },
    active: { badge: 'bg-success-soft text-success', dot: 'bg-green-500' },
    inactive: { badge: 'bg-gray-100 text-gray-500', dot: 'bg-gray-400' },
    paused: { badge: 'bg-paused-soft text-paused', dot: 'bg-orange-600' },
    disabled: { badge: 'bg-gray-100 text-slate-500', dot: 'bg-gray-300' },
    warning: { badge: 'bg-warning-soft text-warning', dot: 'bg-amber-500' },
    danger: { badge: 'bg-danger-soft text-danger', dot: 'bg-red-500' },
  };

  get badgeClass(): string {
    const intent = this.intent();
    if (intent) return this._intents[intent].badge;
    return this.active() ? 'bg-brand-100 text-brand-700' : 'bg-slate-100 text-slate-500';
  }

  get dotClass(): string {
    const intent = this.intent();
    if (intent) return this._intents[intent].dot;
    return this.active() ? 'bg-brand-500' : 'bg-slate-400';
  }

  get displayText(): string {
    if (this.intent()) return this.label();
    return this.active() ? this.activeText() : this.inactiveText();
  }
}
