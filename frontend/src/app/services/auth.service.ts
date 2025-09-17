import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { TokenService } from './token.service';
import { tap } from 'rxjs/operators';
import { Observable } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { of } from 'rxjs';
interface AuthResp { accessToken: string; user?: any; }

@Injectable({ providedIn: 'root' })
export class AuthService {
  private base = '/api/auth';
  constructor(private http: HttpClient, private tokenService: TokenService) {}

  register(payload: { name: string; email: string; password: string }): Observable<AuthResp> {
    return this.http.post<AuthResp>(`${this.base}/register`, payload, { withCredentials: true })
      .pipe(tap(r => { if (r?.accessToken) this.tokenService.setToken(r.accessToken); }));
  }

  login(payload: { email: string; password: string }): Observable<AuthResp> {
    return this.http.post<AuthResp>(`${this.base}/login`, payload, { withCredentials: true })
      .pipe(tap(r => { if (r?.accessToken) this.tokenService.setToken(r.accessToken); }));
  }

  // frontend/src/app/services/auth.service.ts


refresh(): Observable<{ accessToken: string } | null> {
  return this.http
    .post<{ accessToken: string }>(`${this.base}/refresh`, {}, { withCredentials: true })
    .pipe(
      tap(r => { if (r?.accessToken) this.tokenService.setToken(r.accessToken); }),
      // Convert HTTP 401/other errors to null so callers treat it as "no session"
      catchError((err) => {
        // optionally inspect err.status === 401 to treat only auth errors silently
        return of(null);
      })
    );
}


  logout() {
    this.tokenService.clear();
    return this.http.post(`${this.base}/logout`, {}, { withCredentials: true });
  }
}
