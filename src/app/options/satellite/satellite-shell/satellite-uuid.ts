import { Signal, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { map } from 'rxjs';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** UUID of the selected satellite from the `:satelliteUuid` route param; null when absent or malformed. */
export function satelliteUuidParam(): Signal<string | null> {
  const route = inject(ActivatedRoute);
  return toSignal(
    route.paramMap.pipe(
      map((p) => {
        const v = (p.get('satelliteUuid') ?? '').trim();
        return UUID_RE.test(v) ? v : null;
      }),
    ),
    { initialValue: null },
  );
}
