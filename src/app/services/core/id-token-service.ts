import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { map, Observable, of, tap } from 'rxjs';
import { environment } from '../../../environments/environment';

/**
 * Opaque id tokens for URLs. The backend owns the whole scheme: this service only calls the
 * encode/decode endpoints and never inspects, builds or validates a token locally.
 */
@Injectable({ providedIn: 'root' })
export class IdTokenService {
  private http = inject(HttpClient);
  private decoded = new Map<string, number>(); // `${resource}:${token}` -> id, avoids repeated round trips

  // Read lazily: BASE_API_URL is resolved by an app initializer after this service may be created.
  private get path(): string {
    return `${environment.BASE_API_URL}/common/id-tokens`;
  }

  /** Tokens come back in the same order as `ids`. */
  encode(resource: string, ids: number[]): Observable<string[]> {
    return this.http
      .post<{ tokens: string[] }>(`${this.path}/encode/`, { resource, ids })
      .pipe(map((resp) => resp.tokens));
  }

  /** Ids come back in the same order as `tokens`; an invalid token makes the request fail (HTTP 400). */
  decode(resource: string, tokens: string[]): Observable<number[]> {
    const cached = tokens.map((t) => this.decoded.get(`${resource}:${t}`));
    if (cached.length > 0 && cached.every((id) => id !== undefined)) return of(cached as number[]);
    return this.http.post<{ ids: number[] }>(`${this.path}/decode/`, { resource, tokens }).pipe(
      map((resp) => resp.ids),
      tap((ids) => ids.forEach((id, i) => this.decoded.set(`${resource}:${tokens[i]}`, id))),
    );
  }

  decodeOne(resource: string, token: string): Observable<number> {
    return this.decode(resource, [token]).pipe(map((ids) => ids[0]));
  }
}
