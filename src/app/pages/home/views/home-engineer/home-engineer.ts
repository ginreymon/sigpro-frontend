import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TitleCasePipe } from '@angular/common';
import { Subscription } from 'rxjs';
import { UiIcon } from '../../../../shared/elements/ui-icon/ui-icon';
import { MenuService } from '../../../../services/core/menu-service';
import { Module } from '../../../../models/core/module';
import { HomeProductionCoordinator } from '../home-production-coordinator/home-production-coordinator';
import { HomeStampingCoordinator } from '../home-stamping-coordinator/home-stamping-coordinator';

interface AreaTile {
  name: string;
  optionName: string;
  routerLink: string;
  iconName: string;
}

// Module.url -> icon. No hay campo de icono en el modelo, se mapea acá; los módulos
// sin entrada usan DEFAULT_ICON.
const MODULE_ICONS: Record<string, string> = { 
  configuration: 'gears',
};
const DEFAULT_ICON = 'gear';

@Component({
  selector: 'app-home-engineer',
  imports: [UiIcon, RouterLink, TitleCasePipe, HomeProductionCoordinator, HomeStampingCoordinator],
  templateUrl: './home-engineer.html',
  styleUrl: './home-engineer.css',
})
export class HomeEngineer implements OnInit, OnDestroy {
  readonly areas = signal<AreaTile[]>([]);
  /** The menu has not been resolved yet (it starts as null): show the skeleton instead of an empty list. */
  readonly areasLoading = signal(true);

  private menuService = inject(MenuService);
  private menuSub?: Subscription;

  ngOnInit(): void {
    this.menuSub = this.menuService.menu$.subscribe((menu) => {
      this.areas.set(this.buildAreas(menu ?? []));
      this.areasLoading.set(menu === null);
    });
  }

  ngOnDestroy(): void {
    this.menuSub?.unsubscribe();
  }

  private buildAreas(menu: Module[]): AreaTile[] {
    // GET core/menu/ ya viene pre-filtrado por state=True (queryset del backend) y no
    // serializa ese campo — chequear mod.state/op.state acá siempre da undefined y
    // descarta todo. visible es el único filtro real que manda el endpoint.
    // Un módulo solo aparece si tiene una opción marcada is_home_target — no hay
    // fallback a "la primera por order".
    return menu
      .filter((mod) => mod.url)
      .map((mod) => ({
        mod,
        targetOption: (mod.options ?? []).find((op) => op.visible && op.is_home_target),
      }))
      .filter((entry) => entry.targetOption)
      .sort((a, b) => a.mod.order - b.mod.order)
      .map(({ mod, targetOption }) => ({
        name: mod.name,
        optionName: targetOption!.name,
        routerLink: `/${mod.url}/${targetOption!.url}`,
        iconName: MODULE_ICONS[mod.url ?? ''] ?? DEFAULT_ICON,
      }));
  }
}
