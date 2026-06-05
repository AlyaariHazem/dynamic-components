import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { catchError, map, Observable, of, throwError } from 'rxjs';
 
//  import { SanedList, SanedResponse ,LookupList} from '../lookup-select/lookup-select';
 

@Injectable({
  providedIn: 'root',
})
export class LookupListService {
  private url:any;
  constructor(
    private _httpClient: HttpClient,
   ) {}

   getLookupLists<T = LookupList>(
    entity: string,
    session: boolean = true,
    module: string = 'SanedSharedData',
    version: string = 'v1.2',
    query: any = null,
    getAll: boolean = true,
    lookup: boolean = true,
    functionName?: string
  ): Observable<SanedResponse<SanedList<T>>> {
    const base = `${this.getBaseUrl()}/api/default/${module}/${entity}/${version}`;
    const type = getAll ? 'all' : 'page';
    // With functionName: .../{module}/{entity}/{version}/{functionName}
    // Without: .../lookup/page|all or LookupGetPageWithJoiningDate
    if (functionName) {
      this.url = `${base}/${functionName}`;
    } else if (lookup) {
      this.url = `${base}/lookup/${type}`;
    } else {
      this.url = `${base}/LookupGetPageWithJoiningDate`;
    }

    const cacheKey = functionName ? `${entity}_${functionName}` : entity;

    if (session) {
      const seesionData = sessionStorage.getItem(cacheKey);
      if (seesionData) {
        const data: SanedResponse<SanedList<T>> = JSON.parse(seesionData);
        return of(data);
      }
    }
    return this._httpClient
      .post<SanedResponse<SanedList<T>>>(this.url, query ?? {})
      .pipe(
        map((response) => {
          if(session){
          const seesionData = JSON.stringify(response);
          sessionStorage.setItem(cacheKey, seesionData);
          }
          return response;
        })
      )
      .pipe(
        catchError<any, any>((response: any) => {
          return throwError(response.error);
        })
      );
  }
     getBaseDomain():string{
    const host = window.location.origin.split('://')[1];
    const subdomainList = host.split('.');
    if (subdomainList.length > 1) {
      return subdomainList.slice(1).join('.');
    }else{
      return 'stage.nawras.ai';
    }
  }
    getBaseUrl() {
  let origin = '';
  
    const tenant = this.getTenantFromSubdomain();
    origin = `https://${tenant}.${this.getBaseDomain()}`;
 
  return `${origin}`;
}
 getTenantFromSubdomain():string {
  const host = window.location.origin.split('://')[1];
  const subdomainList = host.split('.');
  if (subdomainList.length > 1) {
    return subdomainList[0];
  } else {
    return "staging";
  }
}
}

   interface LookupList<T = { [key: string]: string }> {
    id: string;
    text: string;
    kv: T;
  }
      interface SanedList<Type> {
    items: Type[];
    page?:any;
    pageInfo: {
      totalPages: number;
      totalItems: number;
      pageIndex: number;
      pageSize: number;
    };
  }
  interface SanedResponse<Type> {
        status: number;
        title: string;
        errors: any;
        data: Type;
        lookupsV2: any;
        lookups: any;
      }