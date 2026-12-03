export const environment = {
  BASE_API_URL: 'http://190.61.31.78:8099/api/v1',
  API_URLS: ['http://190.61.31.78:8099/api/v1', 'http://10.0.0.4:8099/api/v1'],
  // Hostnames served behind the nginx proxy (single HTTPS port, API under /api/). When the page
  // is opened from one of them, `${location.origin}/api/v1` is added as an API candidate.
  SAME_ORIGIN_HOSTS: [] as string[],
  ACCESS_TOKEN_NAME: 'access_token',
  REFRESH_TOKEN_NAME: 'refresh_token',
  MENU_NAME: 'menu',
  DEFAULT_PAGE_SIZE: 20,
  ORDER_DETAIL: 'production/order-detail',
  MODULE_PANEL_URL: 'production/module-panel',
  MACHINE_PANEL_URL: 'stamping/machine-panel',
};
