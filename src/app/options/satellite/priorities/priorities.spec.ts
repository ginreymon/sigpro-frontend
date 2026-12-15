import { TestBed } from '@angular/core/testing';
import { Subject, of, throwError } from 'rxjs';
import { SatellitePriorities } from '../../../models/satellite/satellite-priorities';
import { SatellitePrioritiesService } from '../../../services/satellite/satellite-priorities-service';
import { Priorities } from './priorities';

const STATS = { to_send: 1, to_pick_up: 2, in_confection: 3, received: 4, total: 10 };
const DATA: SatellitePriorities = {
  statistics: STATS,
  satellites: [
    { public_id: '6b19541b-533c-43e8-ba22-5dc1fed9e570', name: 'Andina', nit: null, is_active: true, priority_version: 0, published_version: null,  statistics: STATS, production_orders: [] },
    { public_id: '0d3f8c7a-2e41-4b9e-9a57-1c6d2f8b3e10', name: 'San José', nit: '1', is_active: true, priority_version: 0, published_version: null,  statistics: { ...STATS, total: 0 }, production_orders: [] },
  ],
};

describe('Priorities (satellite cards from the API)', () => {
  function setup(getPriorities: () => unknown) {
    TestBed.configureTestingModule({ providers: [{ provide: SatellitePrioritiesService, useValue: { getPriorities } }] });
    return TestBed.runInInjectionContext(() => new Priorities());
  }

  it('is loading until the response arrives, then lists every satellite of the response', () => {
    const pending = new Subject<SatellitePriorities>();
    const page = setup(() => pending);
    expect(page.loading()).toBe(true);

    pending.next(DATA);

    expect(page.loading()).toBe(false);
    expect(page.satellites().map((s) => s.public_id)).toEqual(DATA.satellites.map((s) => s.public_id));
  });

  it('keeps an empty list for an empty response', () => {
    const page = setup(() => of({ statistics: STATS, satellites: [] }));
    expect(page.satellites()).toEqual([]);
    expect(page.failed()).toBe(false);
  });

  it('flags an API failure and retries', () => {
    let calls = 0;
    const page = setup(() => (calls++ === 0 ? throwError(() => new Error('x')) : of(DATA)));
    expect(page.failed()).toBe(true);

    page.load();

    expect(page.failed()).toBe(false);
    expect(page.satellites()).toHaveLength(2);
  });

  it('computes the share of a status from the satellite statistics, 0 when there are no orders', () => {
    const page = setup(() => of(DATA));
    expect(page.share(DATA.satellites[0], 'in_confection')).toBe(30);
    expect(page.share(DATA.satellites[1], 'in_confection')).toBe(0);
  });
});
