import { Injectable } from '@angular/core';
import {
  HttpEvent, HttpInterceptor, HttpHandler, HttpRequest, HttpErrorResponse
} from '@angular/common/http';
import { Observable, BehaviorSubject, throwError } from 'rxjs';
import { catchError, filter, switchMap, take } from 'rxjs/operators';
import { TokenService } from '../services/token.service';
import { AuthService } from '../services/auth.service';

@Injectable()
export class AuthInterceptor implements HttpInterceptor {
  private isRefreshing = false;
  private refreshSubject = new BehaviorSubject<string | null>(null);

  constructor(private tokenService: TokenService, private authService: AuthService) {}

  intercept(req: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    const accessToken = this.tokenService.getToken();
    let authReq = req;
    if (accessToken) {
      authReq = req.clone({ setHeaders: { Authorization: `Bearer ${accessToken}` }});
    }

    return next.handle(authReq).pipe(
      catchError(err => {
        if (err instanceof HttpErrorResponse && err.status === 401 && !req.url.endsWith('/api/auth/refresh')) {
          return this.handle401(authReq, next);
        }
        return throwError(() => err);
      })
    );
  }

 // src/app/interceptors/auth.interceptor.ts
private handle401(req: HttpRequest<any>, next: HttpHandler) {
  if (!this.isRefreshing) {
    this.isRefreshing = true;
    this.refreshSubject.next(null);

    return this.authService.refresh().pipe(
      switchMap((res) => {
        if (!res) {
          // refresh failed → clear tokens and forward error
          this.isRefreshing = false;
          this.tokenService.clear();
          return throwError(() => new Error('Refresh failed'));
        }
        const newToken = res.accessToken;
        this.isRefreshing = false;
        this.refreshSubject.next(newToken);
        const cloned = req.clone({ setHeaders: { Authorization: `Bearer ${newToken}` } });
        return next.handle(cloned);
      }),
      catchError(err => {
        this.isRefreshing = false;
        this.tokenService.clear();
        return throwError(() => err);
      })
    );
  } else {
    return this.refreshSubject.pipe(
      filter(token => token != null),
      take(1),
      switchMap(token => {
        const cloned = req.clone({ setHeaders: { Authorization: `Bearer ${token}` } });
        return next.handle(cloned);
      })
    );
  }
}

  
}
