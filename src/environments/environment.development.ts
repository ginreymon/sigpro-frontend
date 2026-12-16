// Opened through the nginx dev proxy (LAN IP:8100 or the VS Code dev tunnel): the API shares the
// page origin under /api/. Direct `ng serve` access (localhost) keeps using the Django port.
const isLocalhost = ['localhost', '127.0.0.1'].includes(location.hostname);
const viaProxy = !isLocalhost || location.port === '8100';
const apiUrl = viaProxy ? `${location.origin}/api/v1` : 'http://localhost:8000/api/v1';

export const environment = {
  BASE_API_URL: apiUrl,
  API_URLS: [apiUrl],
  SAME_ORIGIN_HOSTS: [] as string[],
  ACCESS_TOKEN_NAME: 'access_token',
  REFRESH_TOKEN_NAME: 'refresh_token',
  MENU_NAME: 'menu',
  DEFAULT_PAGE_SIZE: 20,
};
