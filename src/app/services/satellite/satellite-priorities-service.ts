import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, finalize, map, of, share, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { SatellitePriorities, SatelliteSummary } from '../../models/satellite/satellite-priorities';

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

  /** Replaces the satellite's weekly pickup days; emits the saved days. */
  setPickupDays(uuid: string, pickupWeekdays: number[]): Observable<{ pickup_weekdays: number[] }> {
    return this.http.put<{ pickup_weekdays: number[] }>(`${environment.BASE_API_URL}/satellites/priorities/${uuid}/pickup-days/`, {
      pickup_weekdays: pickupWeekdays,
    });
  }

  /**
   * The satellite linked to the logged-in user (`?mine=true`, resolved by the backend from the session).
   * Emits null when the user has no satellite (404); any other failure is an error.
   */
  getMySatellite(): Observable<SatelliteSummary | null> {
    const params = new HttpParams().set('mine', 'true');
    return this.http.get<SatellitePriorities>(`${environment.BASE_API_URL}/satellites/priorities/`, { params }).pipe(
      map((data) => data.satellites[0] ?? null),
      catchError((err: unknown) => (err instanceof HttpErrorResponse && err.status === 404 ? of(null) : throwError(() => err))),
    );
  }

  /**
   * One satellite with its production orders, filtered by the backend through `?satellite=<uuid>`.
   * Emits null when the backend answers 404 (unknown satellite); any other failure is an error.
   * The returned satellite must carry the requested UUID, so a mismatched payload is never shown.
   */
  getSatellite(uuid: string): Observable<SatelliteSummary | null> {
    const params = new HttpParams().set('satellite', uuid);
    return this.http.get<SatellitePriorities>(`${environment.BASE_API_URL}/satellites/priorities/`, { params }).pipe(
      map((data) => data.satellites.find((s) => s.public_id.toLowerCase() === uuid.toLowerCase()) ?? null),
      catchError((err: unknown) => (err instanceof HttpErrorResponse && err.status === 404 ? of(null) : throwError(() => err))),
    );
  }
}
