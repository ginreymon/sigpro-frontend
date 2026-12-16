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
  // The four satellite pages keep the selected satellite UUID in the URL, so the tabs stay in the same satellite.
  'satellites/home': [{ path: 'home/:satelliteUuid', componentKey: 'satellites/home' }],
  'satellites/statistics': [{ path: 'statistics/:satelliteUuid', componentKey: 'satellites/statistics' }],
  'satellites/deliveries': [{ path: 'deliveries/:satelliteUuid', componentKey: 'satellites/deliveries' }],
  'satellites/documents': [{ path: 'documents/:satelliteUuid', componentKey: 'satellites/documents' }],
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
