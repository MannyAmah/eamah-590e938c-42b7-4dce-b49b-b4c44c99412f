import { Component, OnInit, input, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { OrganizationsService, Org } from '../../../../services/organizations.service';

@Component({
  selector: 'app-org-settings',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div>
      <div class="flex items-center justify-between mb-6">
        <div>
          <h2 class="text-xl font-bold text-gray-800">Organization Settings</h2>
          <p class="text-sm text-gray-400 mt-0.5">Manage your organization hierarchy</p>
        </div>

        <button (click)="showForm.set(!showForm())"
          class="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 text-white text-sm font-semibold rounded-xl hover:bg-indigo-700 active:scale-[0.98] transition-all shadow-sm">
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"/>
          </svg>
          New Sub-Org
        </button>
      </div>

      <!-- Create sub-org form -->
      @if (showForm()) {
        <div class="bg-white border border-gray-200 rounded-xl p-5 mb-6">
          <h3 class="text-sm font-bold text-gray-700 mb-4">Create Sub-Organization</h3>
          <div class="flex items-end gap-3">
            <div class="flex-1">
              <label class="block text-xs font-medium text-gray-500 mb-1.5">Organization Name</label>
              <input type="text" [(ngModel)]="newOrgName"
                placeholder="e.g. Engineering Team"
                class="w-full px-4 py-2.5 text-sm border border-gray-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400" />
            </div>
            <div class="flex gap-2">
              <button (click)="createSubOrg()"
                [disabled]="!newOrgName.trim() || saving()"
                class="px-4 py-2.5 bg-indigo-600 text-white text-sm font-semibold rounded-xl hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all">
                @if (saving()) {
                  <svg class="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"/>
                    <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
                  </svg>
                } @else {
                  Create
                }
              </button>
              <button (click)="showForm.set(false); newOrgName = ''"
                class="px-4 py-2.5 text-sm font-medium text-gray-500 hover:text-gray-700 rounded-xl hover:bg-gray-50 transition-colors">
                Cancel
              </button>
            </div>
          </div>
        </div>
      }

      <!-- Loading -->
      @if (loading()) {
        <div class="flex items-center justify-center py-16 text-gray-400 text-sm">
          <svg class="w-5 h-5 animate-spin mr-2" fill="none" viewBox="0 0 24 24">
            <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"/>
            <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
          </svg>
          Loading organizations...
        </div>
      } @else {
        <!-- Org list -->
        <div class="bg-white border border-gray-200 rounded-xl overflow-hidden">
          <table class="w-full text-sm">
            <thead>
              <tr class="border-b border-gray-100 bg-gray-50/50">
                <th class="text-left px-5 py-3 font-semibold text-gray-600">Organization</th>
                <th class="text-left px-5 py-3 font-semibold text-gray-600">ID</th>
                <th class="text-left px-5 py-3 font-semibold text-gray-600">Type</th>
              </tr>
            </thead>
            <tbody>
              @for (org of organizations(); track org.id) {
                <tr class="border-b border-gray-50 hover:bg-gray-50/50 transition-colors">
                  <td class="px-5 py-3.5">
                    <div class="flex items-center gap-2">
                      <div class="w-8 h-8 rounded-lg flex items-center justify-center"
                        [class]="org.parentId ? 'bg-gray-100' : 'bg-indigo-50'">
                        <svg class="w-4 h-4" [class]="org.parentId ? 'text-gray-500' : 'text-indigo-600'" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"/>
                        </svg>
                      </div>
                      <span class="font-medium text-gray-800">{{ org.name }}</span>
                    </div>
                  </td>
                  <td class="px-5 py-3.5 text-gray-500 font-mono text-xs">{{ org.id | slice:0:8 }}...</td>
                  <td class="px-5 py-3.5">
                    <span class="text-xs font-semibold px-2.5 py-1 rounded-full"
                      [class]="org.parentId ? 'bg-gray-100 text-gray-600' : 'bg-indigo-50 text-indigo-700'">
                      {{ org.parentId ? 'Sub-Org' : 'Root' }}
                    </span>
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="3" class="px-5 py-10 text-center text-gray-400">No organizations found</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }

      <!-- Success -->
      @if (success()) {
        <div class="mt-4 bg-emerald-50 border border-emerald-200 text-emerald-700 px-4 py-3 rounded-lg text-sm">
          {{ success() }}
        </div>
      }

      <!-- Error -->
      @if (error()) {
        <div class="mt-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
          {{ error() }}
        </div>
      }
    </div>
  `,
})
export class OrgSettingsComponent implements OnInit {
  orgId = input.required<string | null>();

  organizations = signal<Org[]>([]);
  loading = signal(true);
  error = signal('');
  success = signal('');
  saving = signal(false);
  showForm = signal(false);
  newOrgName = '';

  constructor(private readonly orgsService: OrganizationsService) {}

  ngOnInit() {
    this.loadOrganizations();
  }

  createSubOrg() {
    const parentId = this.orgId();
    if (!this.newOrgName.trim() || !parentId) return;

    this.saving.set(true);
    this.error.set('');
    this.success.set('');

    this.orgsService.create({ name: this.newOrgName.trim(), parentId }).subscribe({
      next: (org) => {
        this.organizations.update((prev) => [...prev, org]);
        this.newOrgName = '';
        this.showForm.set(false);
        this.saving.set(false);
        this.success.set(`"${org.name}" created successfully`);
        setTimeout(() => this.success.set(''), 3000);
      },
      error: () => {
        this.error.set('Failed to create sub-organization');
        this.saving.set(false);
      },
    });
  }

  private loadOrganizations() {
    this.orgsService.list().subscribe({
      next: (data) => {
        this.organizations.set(data);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Failed to load organizations');
        this.loading.set(false);
      },
    });
  }
}
