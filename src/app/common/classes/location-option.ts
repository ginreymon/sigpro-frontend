import { Directive, effect, inject, Injector, OnInit, untracked } from '@angular/core';
import { MenuService } from '../../services/core/menu-service';
import { RouteContextService } from '../../services/core/route-context-service';
import { Module } from '../../models/core/module';

@Directive()
export abstract class LocationOption implements OnInit {
  private injector = inject(Injector);
  protected modules: Module[] = [];
  protected menuService: MenuService = inject(MenuService);
  protected routeCtxService: RouteContextService = inject(RouteContextService);

  ngOnInit(): void {
    this.initialize();
  }

  get module(): any {
    return this.routeCtxService.module();
  }

  get option(): any {
    return this.routeCtxService.option();
  }

  private initialize() {
    effect(
      () => {
        const menu = this.menuService.menu();
        const modules = menu
          ? (menu as Module[])
              .map((mod) => {
                const sortedOptions = mod.options
                  ? [...mod.options].sort((a, b) => a.order - b.order)
                  : [];
                return { ...mod, options: sortedOptions, state: false };
              })
              .sort((a, b) => a.order - b.order)
          : [];
        this.modules = modules;
        untracked(() => this.routeCtxService.setMenu(modules));
      },
      { injector: this.injector },
    );
  }
}
