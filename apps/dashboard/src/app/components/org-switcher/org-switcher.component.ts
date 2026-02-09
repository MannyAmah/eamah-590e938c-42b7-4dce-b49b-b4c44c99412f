import { Component, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';

export interface Org {
  id: string;
  name: string;
  parentId?: string | null;
}

@Component({
  selector: 'app-org-switcher',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="relative" (click)="open = !open" (keydown.escape)="open = false">
      <button type="button"
        class="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors text-sm font-medium text-gray-700 dark:text-gray-200 min-w-[140px]">
        <svg class="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
            d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"/>
        </svg>
        <span class="truncate max-w-[120px]">{{ currentOrgName() }}</span>
        <svg class="w-3 h-3 text-gray-400 ml-auto transition-transform" [class.rotate-180]="open"
          fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"/>
        </svg>
      </button>

      @if (open) {
        <div class="absolute top-full left-0 mt-1 w-56 bg-white dark:bg-gray-800 rounded-xl shadow-lg border border-gray-200 dark:border-gray-700 py-1 z-50"
          (click)="$event.stopPropagation()">
          @for (org of organizations(); track org.id) {
            <button (click)="selectOrg(org.id)"
              class="w-full text-left px-4 py-2.5 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors flex items-center gap-2"
              [class.bg-indigo-50]="org.id === currentOrgId()"
              [class.text-indigo-700]="org.id === currentOrgId()"
              [class.font-medium]="org.id === currentOrgId()">
              @if (org.parentId) {
                <span class="text-gray-300 ml-2">-</span>
              }
              <span class="truncate">{{ org.name }}</span>
              @if (org.id === currentOrgId()) {
                <svg class="w-4 h-4 text-indigo-500 ml-auto shrink-0" fill="currentColor" viewBox="0 0 20 20">
                  <path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd"/>
                </svg>
              }
            </button>
          } @empty {
            <p class="px-4 py-3 text-sm text-gray-400">No organizations</p>
          }
        </div>
      }
    </div>
  `,
  host: {
    '(document:click)': 'open = false',
  },
})
export class OrgSwitcherComponent {
  organizations = input.required<Org[]>();
  currentOrgId = input.required<string | null>();

  orgChanged = output<string>();

  open = false;

  currentOrgName(): string {
    const orgs = this.organizations();
    const id = this.currentOrgId();
    const org = orgs.find((o) => o.id === id);
    return org?.name ?? 'Select Org';
  }

  selectOrg(orgId: string) {
    this.open = false;
    this.orgChanged.emit(orgId);
  }
}
