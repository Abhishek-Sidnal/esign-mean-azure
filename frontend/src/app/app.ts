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
    // Attempt to rehydrate access token on app start using refresh cookie:
    this.auth.refresh().subscribe({
      next: () => this.loading.set(false),
      error: () => this.loading.set(false)
    });

    // Optional health probe (non-blocking)
    this.health.checkBackend().subscribe();
  }
}
