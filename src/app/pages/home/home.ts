import { Component, OnInit, signal, Type } from '@angular/core';
import { NgComponentOutlet } from '@angular/common';
import { AuthService } from '../../services/auth/auth-service';
import { LoaderService } from '../../services/common/loader-service';
import { PageHeader } from '../../shared/components/layout/page-header/page-header';
import { PanelLayout } from '../../shared/components/layout/panel-layout/panel-layout';
import { homeComponentMap, homeDefaultLoader } from '../../routes/home-component-map';

@Component({
  selector: 'app-home',
  imports: [NgComponentOutlet, PageHeader, PanelLayout],
  templateUrl: './home.html',
  styleUrl: './home.css',
})
export class Home implements OnInit {
  greeting = '';
  homeComponent = signal<Type<any> | null>(null);

  constructor(private authService: AuthService, private loaderService: LoaderService) { }

  private getGreeting(): string {
    const hour = new Date().getHours();
    if (hour < 12) return 'Buenos días';
    if (hour < 18) return 'Buenas tardes';
    return 'Buenas noches';
  }

  async ngOnInit() {
    const user = this.authService.getUser();
    if (!user) return;

    this.greeting = `${this.getGreeting()},`;
    // Keep the page loader up until the role's home view (lazy chunk) is ready, for every role.
    this.loaderService.showLoader();
    try {
      this.homeComponent.set(await (homeComponentMap[user.home_view ?? ''] ?? homeDefaultLoader)());
    } finally {
      this.loaderService.hideLoader();
    }
  }

  get username() {
    const user = this.authService.getUser();
    if (!user) return '';
    return `${user.username ?? ''}`
  }
}
