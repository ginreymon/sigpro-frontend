import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, finalize, share } from 'rxjs';
import { environment } from '../../../environments/environment';
import { SatellitePriorities } from '../../models/satellite/satellite-priorities';

@Injectable({ providedIn: 'root' })
export class SatellitePrioritiesService {
  private http = inject(HttpClient);
  private inFlight?: Observable<SatellitePriorities>;

  /** Concurrent subscribers share one request; nothing is cached afterwards, so every visit sees fresh data. */
  getPriorities(): Observable<SatellitePriorities> {
    return (this.inFlight ??= this.http
      .get<SatellitePriorities>(`${environment.BASE_API_URL}/satellites/priorities/`)
      .pipe(
        finalize(() => (this.inFlight = undefined)),
        share(),
      ));
  }
}
