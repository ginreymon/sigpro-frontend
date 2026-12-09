import { Route } from '@angular/router';
import { environment } from '../../environments/environment';
import { accessGuard } from '../guards/access-guard';
import { Module } from '../models/core/module';
import { componentMap } from './component-map';

// Component-map keys whose page also serves a detail view at `<url>/:publicId` (opaque public UUID).
const DETAIL_ROUTE_KEYS = new Set(['satellites/priorities']);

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
      return DETAIL_ROUTE_KEYS.has(key) ? [route, { ...route, path: `${op.url}/:publicId` }] : [route];
    });

    return {
      path: mod.url,
      children,
    } as Route;
  });
}
