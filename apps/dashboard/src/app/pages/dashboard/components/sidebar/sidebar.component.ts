import { Component, input, output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';

export type DashboardTab = 'tasks' | 'users' | 'audit' | 'org-settings';

export interface SidebarTab {
  id: DashboardTab;
  label: string;
  icon: string;
}

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule],
  template: `
    <!-- Mobile toggle -->
    <button (click)="mobileOpen.set(!mobileOpen())"
      class="md:hidden fixed top-20 left-3 z-50 p-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-sm"
      style="line-height: 0">
      <svg class="w-5 h-5 text-gray-600 dark:text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16"/>
      </svg>
    </button>

    <!-- Backdrop -->
    @if (mobileOpen()) {
      <div class="fixed inset-0 bg-black/30 z-40 md:hidden" (click)="mobileOpen.set(false)"></div>
    }

    <!-- Sidebar -->
    <aside
      class="fixed top-16 left-0 h-[calc(100vh-4rem)] w-60 bg-white dark:bg-gray-900 border-r border-gray-200 dark:border-gray-700 z-40 transition-transform duration-200 flex flex-col"
      [class]="{
        '-translate-x-full md:translate-x-0': !mobileOpen(),
        'translate-x-0': mobileOpen()
      }">
      <nav class="flex-1 py-4 px-3 space-y-1">
        @for (tab of visibleTabs(); track tab.id) {
          <button (click)="selectTab(tab.id)"
            class="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors"
            [class]="{
              'bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-400': activeTab() === tab.id,
              'text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-gray-200': activeTab() !== tab.id
            }">
            <span class="w-5 h-5 flex items-center justify-center" [innerHTML]="tab.icon"></span>
            {{ tab.label }}
          </button>
        }
      </nav>

      <!-- Role badge at bottom -->
      <div class="px-4 py-3 border-t border-gray-100 dark:border-gray-800">
        <span class="text-xs font-semibold uppercase tracking-wider"
          [class]="{
            'text-indigo-600': role() === 'Owner',
            'text-emerald-600': role() === 'Admin',
            'text-gray-400': role() === 'Viewer'
          }">
          {{ role() }} Dashboard
        </span>
      </div>
    </aside>
  `,
})
export class SidebarComponent {
  role = input.required<string | null>();
  activeTab = input.required<DashboardTab>();
  tabChanged = output<DashboardTab>();

  mobileOpen = signal(false);

  private allTabs: SidebarTab[] = [
    {
      id: 'tasks',
      label: 'Tasks',
      icon: '<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4"/></svg>',
    },
    {
      id: 'users',
      label: 'User Management',
      icon: '<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"/></svg>',
    },
    {
      id: 'audit',
      label: 'Audit Logs',
      icon: '<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/></svg>',
    },
    {
      id: 'org-settings',
      label: 'Organization Settings',
      icon: '<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"/></svg>',
    },
  ];

  visibleTabs = () => {
    const r = this.role();
    return this.allTabs.filter((tab) => {
      if (tab.id === 'tasks') return true;
      if (tab.id === 'users') return r === 'Owner';
      if (tab.id === 'audit') return r === 'Owner' || r === 'Admin';
      if (tab.id === 'org-settings') return r === 'Owner';
      return false;
    });
  };

  selectTab(tab: DashboardTab) {
    this.tabChanged.emit(tab);
    this.mobileOpen.set(false);
  }
}
