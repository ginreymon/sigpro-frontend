import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { SatelliteOrderService } from './satellite-order-service';

const UUID = '6b19541b-533c-43e8-ba22-5dc1fed9e570';
const VERSIONS = { priority_version: 4, published_version: 3 };

describe('SatelliteOrderService.savePriorities', () => {
  let service: SatelliteOrderService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(SatelliteOrderService);
    http = TestBed.inject(HttpTestingController);
  });

  const expectPut = () => http.expectOne((r) => r.method === 'PUT' && r.url.endsWith(`/satellites/priorities/${UUID}/orders/`));

  it('keeps the previous body when no SKUs are given', () => {
    service.savePriorities(UUID, 3, ['2', '1']).subscribe();
    const req = expectPut();
    expect(req.request.body).toEqual({ version: 3, order: [2, 1] });
    req.flush(VERSIONS);
  });

  it('sends the SKUs of the OP with their column position and the selection mode', () => {
    const skus = { op_rowid: 1, selection_mode: 'SIZE' as const, items: [{ sku_rowid: 30, position: 1 }, { sku_rowid: 10, position: 1 }, { sku_rowid: 20, position: 2 }] };
    service.savePriorities(UUID, 3, ['2', '1'], undefined, skus).subscribe();
    const req = expectPut();
    expect(req.request.body).toEqual({ version: 3, order: [2, 1], skus: [skus] });
    req.flush(VERSIONS);
  });

  it('still sends the inputs-sent flag together with the SKUs', () => {
    const skus = { op_rowid: 1, selection_mode: 'SKU' as const, items: [{ sku_rowid: 5, position: 1 }] };
    service.savePriorities(UUID, 3, ['1'], '1', skus).subscribe();
    const req = expectPut();
    expect(req.request.body.inputs_sent_op_rowid).toBe(1);
    expect(req.request.body.skus).toEqual([skus]);
    req.flush(VERSIONS);
  });
});
