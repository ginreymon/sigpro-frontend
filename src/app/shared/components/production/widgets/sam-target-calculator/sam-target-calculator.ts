import { Component, Input, inject } from '@angular/core';
import { SamCalculatorStateService } from './sam-calculator-state';

@Component({
  selector: 'app-sam-target-calculator',
  templateUrl: './sam-target-calculator.html',
  host: { style: 'display: contents' },
})
export class SamTargetCalculator {
  @Input({ required: true }) samValue!: string | null;
  @Input({ required: true }) calcId!: number;

  private stateService = inject(SamCalculatorStateService);

  toggle(event: MouseEvent): void {
    event.stopPropagation();
    // Keyboard activation reports no pointer position (detail 0): anchor the panel to the button instead.
    const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
    const fromKeyboard = event.detail === 0;
    this.stateService.open({
      id: this.calcId,
      samValue: this.samValue!,
      clickX: fromKeyboard ? rect.left : event.clientX,
      clickY: fromKeyboard ? rect.bottom : event.clientY,
    });
  }
}
