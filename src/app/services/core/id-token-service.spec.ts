import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { IdTokenService } from './id-token-service';

describe('IdTokenService', () => {
  let service: IdTokenService;
  let http: HttpTestingController;
  const base = () => `${environment.BASE_API_URL}/common/id-tokens`;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(IdTokenService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('posts resource and ids to the encode endpoint and returns the tokens untouched', () => {
    let result: string[] = [];
    service.encode('satellite', [1, 2]).subscribe((t) => (result = t));

    const req = http.expectOne(`${base()}/encode/`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ resource: 'satellite', ids: [1, 2] });
    req.flush({ tokens: ['v1.xxx', 'v1.yyy'] });

    expect(result).toEqual(['v1.xxx', 'v1.yyy']);
  });

  it('posts resource and tokens to the decode endpoint and returns the ids', () => {
    let result: number[] = [];
    service.decode('satellite', ['v1.xxx']).subscribe((ids) => (result = ids));

    const req = http.expectOne(`${base()}/decode/`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ resource: 'satellite', tokens: ['v1.xxx'] });
    req.flush({ ids: [1] });

    expect(result).toEqual([1]);
  });

  it('does not call the backend again for an already decoded token', () => {
    service.decodeOne('satellite', 'v1.xxx').subscribe();
    http.expectOne(`${base()}/decode/`).flush({ ids: [1] });

    let id = 0;
    service.decodeOne('satellite', 'v1.xxx').subscribe((v) => (id = v));

    expect(id).toBe(1);
  });

  it('propagates the HTTP 400 of an invalid token', () => {
    let status = 0;
    service.decodeOne('satellite', 'garbage').subscribe({ error: (e) => (status = e.status) });

    http.expectOne(`${base()}/decode/`).flush({ detail: 'invalid', code: 'invalid_token' }, { status: 400, statusText: 'Bad Request' });

    expect(status).toBe(400);
  });
});
