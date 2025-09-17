import { Component, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { CommonModule, NgIf } from '@angular/common';
import { AuthService } from './services/auth.service';
import { HealthService } from './services/health.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, CommonModule, NgIf],
  template: `
    <div class="app-shell">
      <header class="header"><a routerLink="/">E-Sign</a></header>

      @if (loading())
      {
        <div class="loading">Restoring session…</div>
      }
      @else
      {
        <router-outlet></router-outlet>
      }

      <footer class="footer">© {{year}}</footer>
    </div>
  `,
  styleUrls: ['./app.scss']
})
export class App {
  loading = signal(true);
  year = new Date().getFullYear();

  constructor(private auth: AuthService, private health: HealthService) {
    this.auth.refresh().subscribe({
    next: (res) => {
      if (res && res.accessToken) {
        // session restored
        this.loading.set(false);
      } else {
        // no session (null) — not an error, just anonymous user
        this.loading.set(false);
        // optional: redirect to login automatically:
        // this.router.navigate(['/login']);
      }
    },
    error: () => {
      // With AuthService.catchError above this shouldn't fire, but be safe:
      this.loading.set(false);
    }
  });

  // Optional non-blocking health check
  this.health.checkBackend().subscribe({ next: () => {}, error: () => {} });
  }
}
