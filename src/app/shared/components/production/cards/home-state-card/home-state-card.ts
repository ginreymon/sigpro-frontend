import { Component, Input } from '@angular/core';
import { UiIcon } from '../../../../elements/ui-icon/ui-icon';

/** Empty / error placeholder with the same footprint as the other home sections. */
@Component({
  selector: 'app-home-state-card',
  imports: [UiIcon],
  host: { class: 'block' },
  templateUrl: './home-state-card.html',
})
export class HomeStateCard {
  @Input() variant: 'empty' | 'error' = 'empty';
  @Input() title = '';
  @Input() message = '';
}
