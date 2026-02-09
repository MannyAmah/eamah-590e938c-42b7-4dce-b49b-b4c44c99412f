// apps/dashboard/src/app/pages/login/login.component.ts
import { Component, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, ActivatedRoute, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { getDashboardRouteForRole } from '../../services/role.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <!-- Container with Tailwind classes + inline fallback -->
    <div class="login-container" style="min-height: 100vh; background-color: #f9fafb; display: flex; align-items: center; justify-content: center; padding: 1rem;">
      <div class="login-wrapper" style="width: 100%; max-width: 28rem;">
        <!-- Header -->
        <div class="header-section" style="text-align: center; margin-bottom: 2.5rem;">
          <h1 class="app-title" style="font-size: 1.875rem; font-weight: 700; color: #111827; margin-bottom: 0.5rem;">
            Secure Task Management System
          </h1>
          <p class="app-subtitle" style="color: #4b5563; font-size: 0.875rem;">
            Secure access to your workspace
          </p>
        </div>

        <!-- Login Card -->
        <div class="login-card" style="background-color: white; border-radius: 0.5rem; border: 1px solid #e5e7eb; box-shadow: 0 1px 3px 0 rgba(0, 0, 0, 0.1); padding: 2rem;">
          <!-- Welcome Section -->
          <div class="welcome-section" style="margin-bottom: 2rem;">
            <h2 class="welcome-title" style="font-size: 1.5rem; font-weight: 600; color: #111827; margin-bottom: 0.5rem;">
              Welcome back
            </h2>
            <p class="welcome-subtitle" style="color: #6b7280; font-size: 0.875rem;">
              Fill in your credentials below to log in
            </p>
          </div>

          <!-- Alerts -->
          @if (success()) {
            <div class="alert alert-success" style="padding: 1rem; border-radius: 0.375rem; margin-bottom: 1.5rem; background-color: #f0fdf4; border: 1px solid #bbf7d0; color: #166534;">
              <p style="font-size: 0.875rem;">{{ success() }}</p>
            </div>
          }

          @if (error()) {
            <div class="alert alert-error" style="padding: 1rem; border-radius: 0.375rem; margin-bottom: 1.5rem; background-color: #fef2f2; border: 1px solid #fecaca; color: #991b1b;">
              <p style="font-size: 0.875rem;">{{ error() }}</p>
            </div>
          }

          <!-- Login Form -->
          <form (ngSubmit)="onLogin()" style="display: flex; flex-direction: column; gap: 1.5rem;">
            <!-- Email -->
            <div>
              <label for="email" style="display: block; font-size: 0.875rem; font-weight: 500; color: #374151; margin-bottom: 0.5rem;">
                Email address
              </label>
              <input
                id="email"
                type="email"
                [(ngModel)]="email"
                name="email"
                required
                autocomplete="email"
                style="width: 100%; padding: 0.75rem 1rem; border: 1px solid #d1d5db; border-radius: 0.375rem; font-size: 0.875rem; color: #111827; background-color: white;"
                placeholder="emmaamah23@gmail.com"
              />
            </div>

            <!-- Password -->
            <div>
              <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.5rem;">
                <label for="password" style="display: block; font-size: 0.875rem; font-weight: 500; color: #374151;">
                  Password
                </label>
                <a href="#" style="font-size: 0.875rem; color: #2563eb; text-decoration: none; font-weight: 500;">
                  Forgot password?
                </a>
              </div>
              <input
                id="password"
                type="password"
                [(ngModel)]="password"
                name="password"
                required
                autocomplete="current-password"
                style="width: 100%; padding: 0.75rem 1rem; border: 1px solid #d1d5db; border-radius: 0.375rem; font-size: 0.875rem; color: #111827; background-color: white;"
                placeholder="••••••••"
              />
            </div>

            <!-- Submit Button -->
            <div>
              <button
                type="submit"
                [disabled]="loading()"
                style="width: 100%; padding: 0.75rem; background-color: #2563eb; color: white; border: none; border-radius: 0.375rem; font-size: 0.875rem; font-weight: 500; cursor: pointer;"
                [style.opacity]="loading() ? '0.5' : '1'"
                [style.cursor]="loading() ? 'not-allowed' : 'pointer'"
              >
                @if (loading()) {
                  <span style="display: flex; align-items: center; justify-content: center; gap: 0.5rem;">
                    <svg style="width: 1.25rem; height: 1.25rem; animation: spin 1s linear infinite;" viewBox="0 0 24 24">
                      <circle style="opacity: 0.25;" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"/>
                      <path style="opacity: 0.75;" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"/>
                    </svg>
                    Signing in...
                  </span>
                } @else {
                  Sign in
                }
              </button>
            </div>
          </form>

          <!-- Sign Up Link -->
          <div style="margin-top: 2rem; padding-top: 2rem; border-top: 1px solid #e5e7eb; text-align: center;">
            <p style="color: #6b7280; font-size: 0.875rem;">
              Don't have an account?
              <a routerLink="/register" style="color: #2563eb; font-weight: 500; text-decoration: none; margin-left: 0.25rem;">
                Sign up
              </a>
            </p>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    /* Animation for spinner */
    @keyframes spin {
      from {
        transform: rotate(0deg);
      }
      to {
        transform: rotate(360deg);
      }
    }

    /* Focus states for inputs */
    input:focus {
      outline: none;
      border-color: #3b82f6;
      box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
    }

    /* Hover state for button */
    button:not(:disabled):hover {
      background-color: #1d4ed8 !important;
    }

    /* Hover state for links */
    a:hover {
      color: #1d4ed8 !important;
      text-decoration: underline !important;
    }

    /* Responsive design */
    @media (max-width: 640px) {
      .login-card {
        padding: 1.5rem !important;
      }
    }
  `]
})
export class LoginComponent implements OnInit {
  email = 'emmaamah23@gmail.com';
  password = '';

  loading = signal(false);
  error = signal('');
  success = signal('');

  constructor(
    private readonly auth: AuthService,
    private readonly router: Router,
    private readonly route: ActivatedRoute,
  ) {}

  ngOnInit() {
    if (this.route.snapshot.queryParams['registered'] === 'true') {
      this.success.set('Account created successfully! Please sign in.');
    }
  }

  onLogin() {
    this.loading.set(true);
    this.error.set('');
    this.success.set('');

    this.auth.login(this.email, this.password).subscribe({
      next: () => {
        this.loading.set(false);
        const route = getDashboardRouteForRole(this.auth.role());
        this.router.navigate([route]);
      },
      error: (err) => {
        this.loading.set(false);
        const msg = err.error?.message;
        this.error.set(
          Array.isArray(msg) ? msg[0] : (msg ?? 'Invalid email or password. Please try again.')
        );
      },
    });
  }
}