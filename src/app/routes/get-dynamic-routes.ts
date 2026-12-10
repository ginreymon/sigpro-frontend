import { Route } from '@angular/router';
import { environment } from '../../environments/environment';
import { accessGuard } from '../guards/access-guard';
import { Module } from '../models/core/module';
import { componentMap } from './component-map';

// Extra child routes of a module option, sharing that option's guard and optionId (same access control).
// Paths are relative to the module (`satellites`): `priorities/:satelliteUuid` is the satellite detail and
// `:uuid/production-orders/:type/:number` the OP detail.
const EXTRA_ROUTES: Record<string, { path: string; componentKey: string }[]> = {
  'satellites/priorities': [
    { path: 'priorities/:satelliteUuid', componentKey: 'satellites/priorities-detail' },
    { path: ':uuid/production-orders/:type/:number', componentKey: 'satellites/order-detail' },
  ],
};

export function getDynamicRoutes(): Route[] {
  const savedMenu = localStorage.getItem(environment.MENU_NAME);
  const menu = savedMenu ? (JSON.parse(savedMenu) as Module[]) : [];

  return menu.map((mod) => {
    const children = mod.options?.flatMap((op): Route[] => {
      const key = `${mod.url}/${op.url}`;
      const loadComponent =
        componentMap[key] ??
        (() =>
          import('../template/route-unavailable/route-unavailable').then((m) => m.RouteUnavailable));

      const route: Route = {
        path: op.url ?? undefined,
        loadComponent,
        canActivate: [accessGuard],
        data: { optionId: op.id },
      };
      // Same component, guard and optionId for the detail route, so access control is identical.
      const extras = (EXTRA_ROUTES[key] ?? []).map((x): Route => ({ ...route, path: x.path, loadComponent: componentMap[x.componentKey] }));
      return [route, ...extras];
    });

    return {
      path: mod.url,
      children,
    } as Route;
  });
}
