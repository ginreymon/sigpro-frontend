import { environment } from '../../environments/environment';
import { getDynamicRoutes } from './get-dynamic-routes';

describe('getDynamicRoutes (satellites)', () => {
  beforeEach(() => {
    localStorage.setItem(
      environment.MENU_NAME,
      JSON.stringify([{ url: 'satellites', options: [{ id: 21, url: 'priorities' }] }]),
    );
  });
  afterEach(() => localStorage.removeItem(environment.MENU_NAME));

  it('registers the satellite detail under /satellites/priorities/:satelliteUuid with the option guard and id', () => {
    const [module] = getDynamicRoutes();
    const paths = module.children!.map((r) => r.path);

    expect(module.path).toBe('satellites');
    expect(paths).toContain('priorities');
    expect(paths).toContain('priorities/:satelliteUuid');
    const detail = module.children!.find((r) => r.path === 'priorities/:satelliteUuid')!;
    expect(detail.data).toEqual({ optionId: 21 });
    expect(detail.canActivate?.length).toBe(1);
  });

  it('keeps the satellite-scoped OP detail at /satellites/:uuid/production-orders/:type/:number', () => {
    const [module] = getDynamicRoutes();
    expect(module.children!.map((r) => r.path)).toContain(':uuid/production-orders/:type/:number');
  });
});
