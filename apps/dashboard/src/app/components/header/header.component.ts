import { Component, inject, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { OrgSwitcherComponent, Org } from '../org-switcher/org-switcher.component';
import { ThemeService } from '../../services/theme.service';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [CommonModule, OrgSwitcherComponent],
  template: `
    <header class="bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-700 sticky top-0 z-40">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        <!-- Left: Logo + Org Switcher -->
        <div class="flex items-center gap-4">
          <div class="flex items-center gap-2.5">
            <div class="w-8 h-8 rounded-lg flex items-center justify-center"
                 style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%)">
              <svg class="w-4.5 h-4.5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                  d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4"/>
              </svg>
            </div>
            <span class="text-lg font-bold text-gray-800 dark:text-gray-100 hidden sm:block">TaskFlow</span>
          </div>

          <div class="h-6 w-px bg-gray-200 dark:bg-gray-700 hidden sm:block"></div>

          <app-org-switcher
            [organizations]="organizations()"
            [currentOrgId]="currentOrgId()"
            (orgChanged)="orgChanged.emit($event)"
          />
        </div>

        <!-- Right: Theme toggle + User info + Logout -->
        <div class="flex items-center gap-3">
          <!-- Dark/Light Toggle -->
          <button (click)="theme.toggle()"
            class="p-2 rounded-lg text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
            [title]="theme.isDark() ? 'Switch to light mode' : 'Switch to dark mode'">
            @if (theme.isDark()) {
              <!-- Sun icon -->
              <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                  d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z"/>
              </svg>
            } @else {
              <!-- Moon icon -->
              <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                  d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z"/>
              </svg>
            }
          </button>

          <div class="hidden sm:flex items-center gap-2">
            <div class="w-8 h-8 rounded-full bg-indigo-100 dark:bg-indigo-900/50 flex items-center justify-center">
              <span class="text-xs font-bold text-indigo-600 dark:text-indigo-400">
                {{ (userEmail() ?? '?')[0].toUpperCase() }}
              </span>
            </div>
            <div class="flex flex-col">
              <span class="text-sm font-medium text-gray-700 dark:text-gray-200 leading-tight">{{ userEmail() }}</span>
              <span class="text-[11px] font-medium leading-tight"
                [class]="role() === 'Owner' ? 'text-indigo-600' : role() === 'Admin' ? 'text-emerald-600' : 'text-gray-400'">
                {{ role() }}
              </span>
            </div>
          </div>
          <button (click)="logout.emit()"
            class="p-2 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
            title="Sign out">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"/>
            </svg>
          </button>
        </div>
      </div>
    </header>
  `,
})
export class HeaderComponent {
  readonly theme = inject(ThemeService);

  organizations = input.required<Org[]>();
  currentOrgId = input.required<string | null>();
  userEmail = input.required<string | null>();
  role = input.required<string | null>();

  orgChanged = output<string>();
  logout = output<void>();
}
