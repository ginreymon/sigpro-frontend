import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import type { Mock } from 'vitest';
import { BehaviorSubject, Observable, Subject, of, throwError } from 'rxjs';
import { SatelliteSummary } from '../../../models/satellite/satellite-priorities';
import { SatellitePrioritiesService } from '../../../services/satellite/satellite-priorities-service';
import { SatellitePrioritiesDetail } from './satellite-priorities-detail';

const UUID = '6b19541b-533c-43e8-ba22-5dc1fed9e570';
const STATS = { to_send: 0, to_pick_up: 0, in_confection: 1, received: 0, total: 1 };
const OTHER = '0d3f8c7a-2e41-4b9e-9a57-1c6d2f8b3e10';
const sat = (id: string, name: string): SatelliteSummary => ({ public_id: id, name, nit: null, is_active: true, priority_version: 0, published_version: null,  statistics: STATS, production_orders: [] });
const BY_UUID: Record<string, SatelliteSummary> = { [UUID]: sat(UUID, 'Andina'), [OTHER]: sat(OTHER, 'Otro') };

describe('SatellitePrioritiesDetail (satellite found by UUID in the response)', () => {
  function setup(uuid: string | null, getSatellite: Mock<(id: string) => Observable<SatelliteSummary | null>> = vi.fn((id: string) => of(BY_UUID[id.toLowerCase()] ?? null))) {
    const params = new BehaviorSubject(convertToParamMap(uuid === null ? {} : { satelliteUuid: uuid }));
    TestBed.configureTestingModule({
      providers: [
        { provide: ActivatedRoute, useValue: { paramMap: params } },
        { provide: SatellitePrioritiesService, useValue: { getSatellite } },
      ],
    });
    return { page: TestBed.runInInjectionContext(() => new SatellitePrioritiesDetail()), getSatellite, params };
  }

  it('requests the satellite by the UUID of the route and shows exactly that one', () => {
    const { page, getSatellite } = setup(UUID);
    expect(getSatellite).toHaveBeenCalledWith(UUID);
    expect(page.readySatellite()?.name).toBe('Andina');
  });

  it('rejects a malformed UUID without calling the API', () => {
    const { page, getSatellite } = setup('123');
    expect(page.state().kind).toBe('invalid');
    expect(getSatellite).not.toHaveBeenCalled();
  });

  it('reports a well-formed UUID that is not in the response', () => {
    const { page } = setup('00000000-0000-0000-0000-000000000000');
    expect(page.state().kind).toBe('not-found');
  });

  it('reports API failures and recovers on retry', () => {
    let fail = true;
    const { page } = setup(UUID, vi.fn((id: string) => (fail ? throwError(() => new Error('x')) : of(BY_UUID[id]))));
    expect(page.state().kind).toBe('error');

    fail = false;
    page.retry();

    expect(page.state().kind).toBe('ready');
  });

  it('follows route parameter changes', () => {
    const { page, params } = setup(UUID);
    params.next(convertToParamMap({ satelliteUuid: OTHER }));
    expect(page.readySatellite()?.name).toBe('Otro');
  });

  it('ignores a stale response when the route changes while a request is pending', () => {
    const slow = new Subject<SatelliteSummary | null>();
    const getSatellite = vi.fn((id: string) => (id === UUID ? slow : of(BY_UUID[id])));
    const { page, params } = setup(UUID, getSatellite);
    expect(page.state().kind).toBe('loading');

    params.next(convertToParamMap({ satelliteUuid: OTHER }));
    slow.next(BY_UUID[UUID]); // late answer of the first route

    expect(page.readySatellite()?.name).toBe('Otro');
  });
});
