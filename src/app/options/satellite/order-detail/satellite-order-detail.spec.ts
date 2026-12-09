import { Location } from '@angular/common';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap } from '@angular/router';
import { BehaviorSubject, of } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { LoaderService } from '../../../services/common/loader-service';
import { WorkSpaceLoaderService } from '../../../services/common/work-space-loader-service';
import { ProductionContextService } from '../../../services/production/production-context-service';
import { SatelliteOrderDetail } from './satellite-order-detail';

const UUID = '6b19541b-533c-43e8-ba22-5dc1fed9e570';
const ORDER = { documentType: 'OP', documentNumber: 687002, colorRows: [] };

describe('SatelliteOrderDetail (OP identified by the route path)', () => {
  const router = { navigate: vi.fn() };
  const context = { load: vi.fn(), updateOrder: vi.fn() };

  function setup(params: Record<string, string>) {
    const paramMap = new BehaviorSubject(convertToParamMap(params));
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: Router, useValue: router },
        { provide: ActivatedRoute, useValue: { paramMap, snapshot: { paramMap: convertToParamMap(params) } } },
        { provide: Location, useValue: { replaceState: vi.fn() } },
        { provide: WorkSpaceLoaderService, useValue: { start: vi.fn(), end: vi.fn() } },
        { provide: LoaderService, useValue: { showLoader: vi.fn(), hideLoader: vi.fn() } },
        { provide: ProductionContextService, useValue: context },
      ],
    });
    environment.BASE_API_URL = 'http://api';
    const page = TestBed.runInInjectionContext(() => new SatelliteOrderDetail());
    return { page, http: TestBed.inject(HttpTestingController) };
  }

  beforeEach(() => vi.clearAllMocks());

  it('loads the order from the satellite endpoint using uuid, type and number from the path', () => {
    context.load.mockReturnValue(of({ session: null, order: null }));
    const { page, http } = setup({ uuid: UUID, type: 'OP', number: '687002' });

    page.ngOnInit();
    const loader = context.load.mock.calls[0][6];
    let result: unknown;
    loader('OP', 687002, null).subscribe((o: unknown) => (result = o));
    http.expectOne(`http://api/satellites/${UUID}/production-orders/OP/687002/`).flush(ORDER);

    expect(context.load.mock.calls[0][0]).toBe('OP');
    expect(context.load.mock.calls[0][1]).toBe(687002);
    expect(result).toEqual(ORDER);
  });

  it('treats an empty-list response (order not allowed for the satellite) as not found', () => {
    context.load.mockReturnValue(of({ session: null, order: null }));
    const { page, http } = setup({ uuid: UUID, type: 'OP', number: '687002' });
    page.ngOnInit();
    const loader = context.load.mock.calls[0][6];
    let result: unknown = 'unset';
    loader('OP', 687002, null).subscribe((o: unknown) => (result = o));
    http.expectOne(`http://api/satellites/${UUID}/production-orders/OP/687002/`).flush([]);

    expect(result).toBeNull();
  });

  it('does not request anything when the number in the path is not numeric', () => {
    const { page } = setup({ uuid: UUID, type: 'OP', number: 'abc' });
    page.ngOnInit();

    expect(context.load).not.toHaveBeenCalled();
    expect(page.productionOrder()).toBeNull();
    expect(page.isLoading()).toBe(false);
  });

  it('goes back to the satellite priorities path', () => {
    const { page } = setup({ uuid: UUID, type: 'OP', number: '687002' });
    page.ngOnInit();
    page.goBack();

    expect(router.navigate).toHaveBeenCalledWith(['/satellites/priorities', UUID]);
  });
});
