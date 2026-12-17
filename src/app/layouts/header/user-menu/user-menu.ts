import { Component, computed, input, output } from '@angular/core';
import { UiIcon } from '../../../shared/elements/ui-icon/ui-icon';

@Component({
  selector: 'app-user-menu',
  imports: [UiIcon],
  templateUrl: './user-menu.html',
  styleUrl: './user-menu.css',
})
export class UserMenu {
  readonly open = input<boolean>(false);
  readonly username = input<string>('Usuario');

  readonly changePassword = output<void>();
  readonly logout = output<void>();

  readonly initial = computed(() => (this.username().trim().charAt(0) || 'U').toUpperCase());
}
