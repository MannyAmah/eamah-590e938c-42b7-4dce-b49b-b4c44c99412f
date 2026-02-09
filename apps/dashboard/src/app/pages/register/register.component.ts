// apps/dashboard/src/app/pages/register/register.component.ts
import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { switchMap } from 'rxjs';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <div class="register-container" style="min-height: 100vh; background-color: #f9fafb; display: flex; align-items: center; justify-content: center; padding: 1rem;">
      <div class="register-wrapper" style="width: 100%; max-width: 28rem;">
        <!-- Header -->
        <div class="header-section" style="text-align: center; margin-bottom: 2.5rem;">
          <h1 class="app-title" style="font-size: 1.875rem; font-weight: 700; color: #111827; margin-bottom: 0.5rem;">
            Secure Task Management System
          </h1>
          <p class="app-subtitle" style="color: #4b5563; font-size: 0.875rem;">
            Create your account
          </p>
        </div>

        <!-- Register Card -->
        <div class="register-card" style="background-color: white; border-radius: 0.5rem; border: 1px solid #e5e7eb; box-shadow: 0 1px 3px 0 rgba(0, 0, 0, 0.1); padding: 2rem;">
          <!-- Welcome Section -->
          <div class="welcome-section" style="margin-bottom: 2rem;">
            <h2 class="welcome-title" style="font-size: 1.5rem; font-weight: 600; color: #111827; margin-bottom: 0.5rem;">
              Create Account
            </h2>
            <p class="welcome-subtitle" style="color: #6b7280; font-size: 0.875rem;">
              Fill in your details to get started
            </p>
          </div>

          <!-- Error Alert -->
          @if (error()) {
            <div class="alert alert-error" style="padding: 1rem; border-radius: 0.375rem; margin-bottom: 1.5rem; background-color: #fef2f2; border: 1px solid #fecaca; color: #991b1b;">
              <p style="font-size: 0.875rem;">{{ error() }}</p>
            </div>
          }

          <!-- Register Form -->
          <form (ngSubmit)="onRegister()" style="display: flex; flex-direction: column; gap: 1.5rem;">
            <!-- Full Name -->
            <div>
              <label for="fullName" style="display: block; font-size: 0.875rem; font-weight: 500; color: #374151; margin-bottom: 0.5rem;">
                Full Name
              </label>
              <input
                id="fullName"
                type="text"
                [(ngModel)]="fullName"
                name="fullName"
                required
                style="width: 100%; padding: 0.75rem 1rem; border: 1px solid #d1d5db; border-radius: 0.375rem; font-size: 0.875rem; color: #111827; background-color: white;"
                placeholder="Enter your full name"
              />
            </div>

            <!-- Email -->
            <div>
              <label for="email" style="display: block; font-size: 0.875rem; font-weight: 500; color: #374151; margin-bottom: 0.5rem;">
                Email Address
              </label>
              <input
                id="email"
                type="email"
                [(ngModel)]="email"
                name="email"
                required
                autocomplete="email"
                style="width: 100%; padding: 0.75rem 1rem; border: 1px solid #d1d5db; border-radius: 0.375rem; font-size: 0.875rem; color: #111827; background-color: white;"
                placeholder="Enter your email"
              />
            </div>

            <!-- Organization -->
            <div>
              <label for="organization" style="display: block; font-size: 0.875rem; font-weight: 500; color: #374151; margin-bottom: 0.5rem;">
                Organization
              </label>
              <select
                id="organization"
                [(ngModel)]="organization"
                name="organization"
                required
                style="width: 100%; padding: 0.75rem 1rem; border: 1px solid #d1d5db; border-radius: 0.375rem; font-size: 0.875rem; color: #111827; background-color: white;"
              >
                <option value="" disabled selected>Select your organization</option>
                <option value="engineering">Engineering Department</option>
                <option value="marketing">Marketing Team</option>
                <option value="sales">Sales Department</option>
                <option value="hr">Human Resources</option>
                <option value="finance">Finance Department</option>
                <option value="operations">Operations</option>
                <option value="other">Other</option>
              </select>
            </div>

            <!-- Password -->
            <div>
              <label for="password" style="display: block; font-size: 0.875rem; font-weight: 500; color: #374151; margin-bottom: 0.5rem;">
                Password
              </label>
              <input
                id="password"
                type="password"
                [(ngModel)]="password"
                name="password"
                required
                autocomplete="new-password"
                style="width: 100%; padding: 0.75rem 1rem; border: 1px solid #d1d5db; border-radius: 0.375rem; font-size: 0.875rem; color: #111827; background-color: white;"
                placeholder="Minimum 8 characters"
              />
            </div>

            <!-- Confirm Password -->
            <div>
              <label for="confirmPassword" style="display: block; font-size: 0.875rem; font-weight: 500; color: #374151; margin-bottom: 0.5rem;">
                Confirm Password
              </label>
              <input
                id="confirmPassword"
                type="password"
                [(ngModel)]="confirmPassword"
                name="confirmPassword"
                required
                autocomplete="new-password"
                style="width: 100%; padding: 0.75rem 1rem; border: 1px solid #d1d5db; border-radius: 0.375rem; font-size: 0.875rem; color: #111827; background-color: white;"
                placeholder="Repeat your password"
              />
            </div>

            <!-- Terms Agreement -->
            <div style="display: flex; align-items: flex-start; gap: 0.75rem;">
              <input
                id="terms"
                type="checkbox"
                [(ngModel)]="acceptedTerms"
                name="acceptedTerms"
                required
                style="margin-top: 0.25rem;"
              />
              <label for="terms" style="font-size: 0.875rem; color: #374151;">
                I agree to the 
                <a href="#" style="color: #2563eb; text-decoration: none;">Terms of Service</a>
                and 
                <a href="#" style="color: #2563eb; text-decoration: none;">Privacy Policy</a>
              </label>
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
                    Creating Account...
                  </span>
                } @else {
                  Create Account
                }
              </button>
            </div>
          </form>

          <!-- Login Link -->
          <div style="margin-top: 2rem; padding-top: 2rem; border-top: 1px solid #e5e7eb; text-align: center;">
            <p style="color: #6b7280; font-size: 0.875rem;">
              Already have an account?
              <a routerLink="/login" style="color: #2563eb; font-weight: 500; text-decoration: none; margin-left: 0.25rem;">
                Sign in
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

    /* Focus states for inputs and select */
    input:focus,
    select:focus {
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

    /* Style for select dropdown */
    select {
      appearance: none;
      background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 24 24' stroke='%236b7280'%3E%3Cpath stroke-linecap='round' stroke-linejoin='round' stroke-width='2' d='M19 9l-7 7-7-7'%3E%3C/path%3E%3C/svg%3E");
      background-repeat: no-repeat;
      background-position: right 1rem center;
      background-size: 1rem;
      padding-right: 2.5rem;
    }

    /* Checkbox styling */
    input[type="checkbox"] {
      width: 1rem;
      height: 1rem;
      border-radius: 0.25rem;
      border: 1px solid #d1d5db;
      cursor: pointer;
    }

    input[type="checkbox"]:checked {
      background-color: #2563eb;
      border-color: #2563eb;
    }

    /* Responsive design */
    @media (max-width: 640px) {
      .register-card {
        padding: 1.5rem !important;
      }
    }
  `]
})
export class RegisterComponent {
  fullName = '';
  email = '';
  organization = '';
  password = '';
  confirmPassword = '';
  acceptedTerms = false;

  loading = signal(false);
  error = signal('');

  constructor(
    private readonly auth: AuthService,
    private readonly router: Router,
  ) {}

  onRegister() {
    this.error.set('');

    // Validation
    if (!this.fullName) {
      this.error.set('Full name is required');
      return;
    }

    if (!this.organization) {
      this.error.set('Please select an organization');
      return;
    }

    if (this.password !== this.confirmPassword) {
      this.error.set('Passwords do not match');
      return;
    }

    if (this.password.length < 8) {
      this.error.set('Password must be at least 8 characters');
      return;
    }

    if (!this.acceptedTerms) {
      this.error.set('You must accept the terms and conditions');
      return;
    }

    this.loading.set(true);

    // FIXED: Only pass email and password to AuthService.register()
    this.auth.register(this.email, this.password).pipe(
      switchMap((res) => this.auth.verify(res.verificationToken)),
    ).subscribe({
      next: () => {
        this.loading.set(false);
        this.router.navigate(['/login'], { queryParams: { registered: 'true' } });
      },
      error: (err) => {
        this.loading.set(false);
        const msg = err.error?.message;
        this.error.set(
          Array.isArray(msg) ? msg[0] : (msg ?? 'Registration failed. Please try again.')
        );
      },
    });
  }
}