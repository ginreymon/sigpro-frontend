import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap } from '@angular/router';
import { BehaviorSubject, of, throwError } from 'rxjs';
import { DialogService } from '../../../services/common/dialog-service';
import { IdTokenService } from '../../../services/core/id-token-service';
import { Priorities } from './priorities';

describe('Priorities (satellite selection by token)', () => {
  const idTokens = { encode: vi.fn(), decodeOne: vi.fn() };
  const dialog = { openToast: vi.fn() };
  const router = { navigate: vi.fn() };

  function setup(param: string | null) {
    const params = param === null ? {} : { satelliteId: param };
    const queryParamMap = new BehaviorSubject(convertToParamMap(params));
    TestBed.configureTestingModule({
      providers: [
        { provide: IdTokenService, useValue: idTokens },
        { provide: DialogService, useValue: dialog },
        { provide: Router, useValue: router },
        { provide: ActivatedRoute, useValue: { queryParamMap, snapshot: { queryParamMap: convertToParamMap(params) } } },
      ],
    });
    return TestBed.runInInjectionContext(() => new Priorities());
  }

  beforeEach(() => {
    vi.clearAllMocks();
    idTokens.encode.mockImplementation((_r: string, ids: number[]) => of(ids.map((id) => `v1.t${id}`)));
  });

  it('exposes the backend tokens as satellite ids', () => {
    const page = setup(null);

    expect(idTokens.encode).toHaveBeenCalledWith('satellite', [1, 2, 3, 4, 5, 6, 7]);
    expect(page.satellites()[0].id).toBe('v1.t1');
  });

  it('keeps the token opaque and selects the satellite it decodes to', () => {
    idTokens.decodeOne.mockReturnValue(of(3));
    const page = setup('v1.t3');

    expect(page.selectedId()).toBe('v1.t3');
    expect(idTokens.decodeOne).toHaveBeenCalledWith('satellite', 'v1.t3');
    expect(page.selected()?.id).toBe('v1.t3');
    expect(page.selected()?.name).toBe('Manufacturas del Valle');
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('accepts a legacy numeric value as an ordinary string handed to decode', () => {
    idTokens.decodeOne.mockReturnValue(of(2));
    const page = setup('2');

    expect(idTokens.decodeOne).toHaveBeenCalledWith('satellite', '2');
    expect(page.selected()?.name).toBe('Taller San José');
  });

  it('treats an undecodable token as no selection: toast and clears the param', () => {
    idTokens.decodeOne.mockReturnValue(throwError(() => ({ status: 400 })));
    const page = setup('garbage');

    expect(page.selected()).toBeNull();
    expect(dialog.openToast).toHaveBeenCalledTimes(1);
    expect(router.navigate).toHaveBeenCalledWith(
      [],
      expect.objectContaining({ queryParams: { satelliteId: null }, queryParamsHandling: 'merge' }),
    );
  });

  it('does not call decode when there is no satelliteId param', () => {
    const page = setup(null);

    expect(page.selectedId()).toBeNull();
    expect(idTokens.decodeOne).not.toHaveBeenCalled();
  });
});
