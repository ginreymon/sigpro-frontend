import { Component, ElementRef, HostListener, OnInit, signal } from '@angular/core';
import { AuthService } from '../../services/auth/auth-service';
import { UserMenu } from './user-menu/user-menu';
import { LocationOption } from '../../common/classes/location-option';
import { RouterLink } from '@angular/router';
import { UiIcon } from '../../shared/elements/ui-icon/ui-icon';
import { TitleCasePipe } from '@angular/common';
import { ChangePasswordModal } from '../../shared/components/layout/change-password-modal/change-password-modal';

@Component({
  selector: 'app-header',
  imports: [UserMenu, RouterLink, UiIcon, TitleCasePipe, ChangePasswordModal],
  templateUrl: './header.html',
  styleUrl: './header.css',
})
export class Header extends LocationOption implements OnInit {  
  showUserMenu = signal(false);
  showChangePassword = signal(false);

  constructor(private authService: AuthService,private elementRef: ElementRef) {
    super();
  }

  @HostListener('document:click', ['$event'])
  handleClickOutside(event: MouseEvent) {
    if (!this.elementRef.nativeElement.contains(event.target)) {
      this.showUserMenu.set(false);
    }
  }

  @HostListener('document:keydown.escape')
  closeUserMenu() {
    this.showUserMenu.set(false);
  }

  get showMenu() {
    return this.menuService.showMenu;
  }

  toggleMenu() {
    this.menuService.showMenu = !this.menuService.showMenu;
    // Side menu and user menu are mutually exclusive
    if (this.menuService.showMenu) this.showUserMenu.set(false);
  }

  toggleShowUserMenu(){
    const value = this.showUserMenu();
    this.showUserMenu.set(!value);
    // Side menu and user menu are mutually exclusive
    if (!value) this.menuService.showMenu = false;
  }

  openChangePassword() {
    this.showUserMenu.set(false);
    this.showChangePassword.set(true);
  }

  getUser() {
    const user = this.authService.getUser();
    if (!user) return 'Usuario';

    return `${user.username}`;
  }

  logout() {
    this.authService.logout();
  }

  getOptionName() {
    return !this.option ? '' : `${this.option.name}`;
  }
}
