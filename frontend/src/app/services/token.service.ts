import { Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class TokenService {
  private tokenSignal = signal<string | null>(null);

  setToken(t: string | null) { this.tokenSignal.set(t); }
  getToken(): string | null { return this.tokenSignal(); }
  token() { return this.tokenSignal; }
  clear() { this.tokenSignal.set(null); }
}
