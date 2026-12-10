import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { SatellitePrioritiesService } from './satellite-priorities-service';

const UUID = '6b19541b-533c-43e8-ba22-5dc1fed9e570';
const STATS = { to_send: 0, to_pick_up: 0, in_confection: 0, received: 0, total: 0 };
const sat = (id: string) => ({ public_id: id, name: 'x', nit: null, is_active: true, statistics: STATS, production_orders: [] });

describe('SatellitePrioritiesService.getSatellite', () => {
  let service: SatellitePrioritiesService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(SatellitePrioritiesService);
    http = TestBed.inject(HttpTestingController);
  });

  const flush = () => http.expectOne((r) => r.url.endsWith('/satellites/priorities/') && r.params.get('satellite') === UUID);

  it('filters on the backend by the satellite UUID and returns that satellite', () => {
    let result: unknown;
    service.getSatellite(UUID).subscribe((s) => (result = s));
    flush().flush({ statistics: STATS, satellites: [sat(UUID)] });
    expect((result as { public_id: string }).public_id).toBe(UUID);
  });

  it('never returns a satellite whose UUID differs from the requested one', () => {
    let result: unknown = 'unset';
    service.getSatellite(UUID).subscribe((s) => (result = s));
    flush().flush({ statistics: STATS, satellites: [sat('0d3f8c7a-2e41-4b9e-9a57-1c6d2f8b3e10')] });
    expect(result).toBeNull();
  });

  it('maps a 404 to null and rethrows other failures', () => {
    let notFound: unknown = 'unset';
    let failure: unknown;
    service.getSatellite(UUID).subscribe((s) => (notFound = s));
    flush().flush({}, { status: 404, statusText: 'Not Found' });
    service.getSatellite(UUID).subscribe({ error: (e) => (failure = e) });
    flush().flush({}, { status: 503, statusText: 'Unavailable' });
    expect(notFound).toBeNull();
    expect(failure).toBeTruthy();
  });
});
