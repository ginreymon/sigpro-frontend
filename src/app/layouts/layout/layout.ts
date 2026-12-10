import { Component } from '@angular/core';
import { Header } from '../header/header';
import { Menu } from '../menu/menu';
import { RouterOutlet } from '@angular/router';
import { ConfirmBox } from "../../shared/components/notifications/confirm-box/confirm-box";
import { Toast } from "../../shared/components/notifications/toast/toast";
import { QuickSearch } from "../../shared/components/widgets/quick-search/quick-search";
import { UiLoader } from "../../shared/elements/ui-loader/ui-loader";

@Component({
  selector: 'app-layout',
  imports: [Header, Menu, RouterOutlet, ConfirmBox, Toast, UiLoader, QuickSearch],
  templateUrl: './layout.html',
  styleUrl: './layout.css',
})
export class Layout {
  /** Skip link target: moves focus to the main region without changing the route. */
  focusMain(): void {
    document.getElementById('main-content')?.focus();
  }
}
