import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { BehaviorSubject, of, throwError } from 'rxjs';
import { SatellitePriorities } from '../../../models/satellite/satellite-priorities';
import { SatellitePrioritiesService } from '../../../services/satellite/satellite-priorities-service';
import { SatellitePrioritiesDetail } from './satellite-priorities-detail';

const UUID = '6b19541b-533c-43e8-ba22-5dc1fed9e570';
const STATS = { to_send: 0, to_pick_up: 0, in_confection: 1, received: 0, total: 1 };
const DATA: SatellitePriorities = {
  statistics: STATS,
  satellites: [
    { public_id: UUID, name: 'Andina', nit: null, is_active: true, statistics: STATS, production_orders: [] },
    { public_id: '0d3f8c7a-2e41-4b9e-9a57-1c6d2f8b3e10', name: 'Otro', nit: null, is_active: true, statistics: STATS, production_orders: [] },
  ],
};

describe('SatellitePrioritiesDetail (satellite found by UUID in the response)', () => {
  function setup(uuid: string | null, getPriorities = vi.fn(() => of(DATA))) {
    const params = new BehaviorSubject(convertToParamMap(uuid === null ? {} : { satelliteUuid: uuid }));
    TestBed.configureTestingModule({
      providers: [
        { provide: ActivatedRoute, useValue: { paramMap: params } },
        { provide: SatellitePrioritiesService, useValue: { getPriorities } },
      ],
    });
    return { page: TestBed.runInInjectionContext(() => new SatellitePrioritiesDetail()), getPriorities, params };
  }

  it('shows only the satellite whose UUID matches, ignoring case', () => {
    const { page } = setup(UUID.toUpperCase());
    expect(page.readySatellite()?.name).toBe('Andina');
  });

  it('rejects a malformed UUID without calling the API', () => {
    const { page, getPriorities } = setup('123');
    expect(page.state().kind).toBe('invalid');
    expect(getPriorities).not.toHaveBeenCalled();
  });

  it('reports a well-formed UUID that is not in the response', () => {
    const { page } = setup('00000000-0000-0000-0000-000000000000');
    expect(page.state().kind).toBe('not-found');
  });

  it('reports API failures and recovers on retry', () => {
    let fail = true;
    const { page } = setup(UUID, vi.fn(() => (fail ? throwError(() => new Error('x')) : of(DATA))));
    expect(page.state().kind).toBe('error');

    fail = false;
    page.retry();

    expect(page.state().kind).toBe('ready');
  });

  it('follows route parameter changes', () => {
    const { page, params } = setup(UUID);
    params.next(convertToParamMap({ satelliteUuid: '0d3f8c7a-2e41-4b9e-9a57-1c6d2f8b3e10' }));
    expect(page.readySatellite()?.name).toBe('Otro');
  });
});
