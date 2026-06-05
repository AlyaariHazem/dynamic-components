import { HttpClient } from '@angular/common/http';
import { Inject, Injectable, InjectionToken, Optional } from '@angular/core';
import { Observable, of } from 'rxjs';
import { catchError, map, shareReplay } from 'rxjs/operators';

export const LOCALIZED_LANGUAGE_ENDPOINT = new InjectionToken<string>(
  'LOCALIZED_LANGUAGE_ENDPOINT'
);

export type SystemLanguage = {
  id: string;
  name: string;
  isRtl: boolean;
  code: number;
  languageCode: string;
};

@Injectable({ providedIn: 'root' })
export class LanguageService {
  private readonly cache: Record<string, Observable<SystemLanguage[]>> = {};

  constructor(
    private readonly http: HttpClient,
    @Optional()
    @Inject(LOCALIZED_LANGUAGE_ENDPOINT)
    private readonly defaultEndpoint?: string
  ) {}

  getLanguages(endpoint?: string): Observable<SystemLanguage[]> {
    const url = endpoint || this.defaultEndpoint;
    if (!url) {
      return of([]);
    }
    if (!this.cache[url]) {
      this.cache[url] = this.http.post<unknown>(url, {}).pipe(
        map((res) => {
          const body = res as {
            data?: { items?: SystemLanguage[] } | SystemLanguage[];
            items?: SystemLanguage[];
          };
          const data = body?.data;
          if (Array.isArray(data)) {
            return data;
          }
          return (data?.items ?? body?.items ?? []) as SystemLanguage[];
        }),
        catchError(() => of([] as SystemLanguage[])),
        shareReplay(1)
      );
    }
    return this.cache[url];
  }
}
