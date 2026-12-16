import { Component, Input } from '@angular/core';

/**
 * Shared page frame and the single owner of the vertical rhythm of a view: header slot + divider,
 * then a scrollable content slot. <main> supplies the horizontal inset from `sm` up, so this only
 * adds the top inset <main> lacks on phones. Fills the height of <main> so the content scrolls
 * (and its scrollbars sit) at the bottom of the screen.
 */
@Component({
  selector: 'app-panel-layout',
  imports: [],
  templateUrl: './panel-layout.html',
  host: { class: 'block h-full' },
})
export class PanelLayout {
  @Input() padded = false;
}
