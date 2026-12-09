import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
import { Priorities } from './priorities';

const FIRST_ID = '6b19541b-533c-43e8-ba22-5dc1fed9e570';

describe('Priorities (satellite selection by public id in the path)', () => {
  const router = { navigate: vi.fn() };

  function setup(publicId: string | null) {
    const params = publicId === null ? {} : { publicId };
    const paramMap = new BehaviorSubject(convertToParamMap(params));
    TestBed.configureTestingModule({
      providers: [
        { provide: Router, useValue: router },
        { provide: ActivatedRoute, useValue: { paramMap, snapshot: { paramMap: convertToParamMap(params) } } },
      ],
    });
    return TestBed.runInInjectionContext(() => new Priorities());
  }

  beforeEach(() => vi.clearAllMocks());

  it('lists satellites identified only by a public UUID', () => {
    const page = setup(null);

    expect(page.satellites()).toHaveLength(7);
    expect(page.satellites()[0].publicId).toBe(FIRST_ID);
    expect(Object.keys(page.satellites()[0])).not.toContain('satelliteId');
    expect(page.selectedId()).toBeNull();
    expect(page.selected()).toBeNull();
  });

  it('selects the satellite whose publicId matches the path param', () => {
    const page = setup(FIRST_ID);

    expect(page.selectedId()).toBe(FIRST_ID);
    expect(page.selected()?.name).toBe('Confecciones Andina');
  });

  it('treats an unknown publicId as selected but not found', () => {
    const page = setup('00000000-0000-0000-0000-000000000000');

    expect(page.selectedId()).not.toBeNull();
    expect(page.selected()).toBeNull();
  });

  it('ignores an empty path param', () => {
    const page = setup('  ');

    expect(page.selectedId()).toBeNull();
  });

  it('navigates back to the list path without query params', () => {
    const page = setup(FIRST_ID);

    page.back();

    expect(router.navigate).toHaveBeenCalledWith(['/satellites/priorities']);
  });
});
