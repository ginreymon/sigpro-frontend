import { TestBed } from '@angular/core/testing';
import { UiPriorityBadge } from './ui-priority-badge';

describe('UiPriorityBadge', () => {
  function render(sent: boolean) {
    const fixture = TestBed.createComponent(UiPriorityBadge);
    fixture.componentRef.setInput('rank', 3);
    fixture.componentRef.setInput('sent', sent);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('shows the envelope with an accessible label when sent', () => {
    const el = render(true);
    const envelope = el.querySelector('[data-testid="priority-sent"]');
    expect(envelope).not.toBeNull();
    expect(envelope?.getAttribute('title')).toBe('Enviada como prioridad');
    expect(envelope?.getAttribute('aria-label')).toBe('Enviada como prioridad');
    expect(el.querySelector('span[tabindex]')?.getAttribute('aria-label')).toBe('Prioridad 3, enviada como prioridad');
  });

  it('hides the envelope when not sent and keeps the rank', () => {
    const el = render(false);
    expect(el.querySelector('[data-testid="priority-sent"]')).toBeNull();
    const circle = el.querySelector('span[tabindex]');
    expect(circle?.textContent?.trim()).toBe('3');
    expect(circle?.getAttribute('aria-label')).toBe('Prioridad 3');
  });
});
