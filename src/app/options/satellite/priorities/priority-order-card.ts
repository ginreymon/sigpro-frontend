import { Component, input, output } from '@angular/core';
import { DatePipe } from '@angular/common';
import { SatelliteOrder } from '../../../services/satellite/satellite-order-service';

@Component({
  selector: 'app-priority-order-card',
  imports: [DatePipe],
  templateUrl: './priority-order-card.html',
  host: { class: 'block' },
})
export class PriorityOrderCard {
  item = input.required<SatelliteOrder>();
  rank = input.required<number>();
  draggable = input(true);
  dragging = input(false);

  handleDown = output<PointerEvent>();
  handleMove = output<PointerEvent>();
  handleUp = output<PointerEvent>();
  handleKey = output<KeyboardEvent>();
}
