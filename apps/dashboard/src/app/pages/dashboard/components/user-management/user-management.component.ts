import { Component, OnInit, input, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { OrganizationsService, OrgMember } from '../../../../services/organizations.service';

@Component({
  selector: 'app-user-management',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div>
      <div class="flex items-center justify-between mb-6">
        <div>
          <h2 class="text-xl font-bold text-gray-800 dark:text-gray-100">User Management</h2>
          <p class="text-sm text-gray-400 mt-0.5">Manage roles and access for your organization</p>
        </div>

        <button (click)="showInviteForm.set(!showInviteForm())"
          class="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 text-white text-sm font-semibold rounded-xl hover:bg-indigo-700 active:scale-[0.98] transition-all shadow-sm">
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z"/>
          </svg>
          Add User
        </button>
      </div>

      <!-- Invite Form -->
      @if (showInviteForm()) {
        <div class="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-5 mb-6">
          <h3 class="text-sm font-bold text-gray-700 dark:text-gray-200 mb-4">Add New User</h3>
          <p class="text-xs text-gray-400 mb-4">Create a new user account and assign a role. The user will log in with these credentials.</p>
          <div class="flex flex-wrap items-end gap-3">
            <div class="flex-1 min-w-[180px]">
              <label class="block text-xs font-medium text-gray-500 mb-1.5">Email</label>
              <input type="email" [(ngModel)]="inviteEmail"
                placeholder="e.g. user@gmail.com"
                class="w-full px-4 py-2.5 text-sm border border-gray-200 dark:border-gray-600 rounded-xl bg-white dark:bg-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400" />
            </div>
            <div class="flex-1 min-w-[180px]">
              <label class="block text-xs font-medium text-gray-500 mb-1.5">Password</label>
              <input type="password" [(ngModel)]="invitePassword"
                placeholder="Min 8 characters"
                class="w-full px-4 py-2.5 text-sm border border-gray-200 dark:border-gray-600 rounded-xl bg-white dark:bg-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400" />
            </div>
            <div>
              <label class="block text-xs font-medium text-gray-500 mb-1.5">Role</label>
              <select [(ngModel)]="inviteRole"
                class="px-4 py-2.5 text-sm border border-gray-200 dark:border-gray-600 rounded-xl bg-white dark:bg-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400">
                <option value="Admin">Admin</option>
                <option value="Viewer">Viewer</option>
              </select>
            </div>
            <div class="flex gap-2">
              <button (click)="onInvite()"
                [disabled]="!inviteEmail.trim() || invitePassword.length < 8 || saving()"
                class="px-4 py-2.5 bg-indigo-600 text-white text-sm font-semibold rounded-xl hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all">
                @if (saving()) {
                  <svg class="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"/>
                    <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
                  </svg>
                } @else {
                  Add
                }
              </button>
              <button (click)="showInviteForm.set(false); inviteEmail = ''; invitePassword = ''"
                class="px-4 py-2.5 text-sm font-medium text-gray-500 hover:text-gray-700 rounded-xl hover:bg-gray-50 transition-colors">
                Cancel
              </button>
            </div>
          </div>
        </div>
      }

      <!-- Success -->
      @if (successMsg()) {
        <div class="bg-emerald-50 border border-emerald-200 text-emerald-700 px-4 py-3 rounded-lg text-sm mb-4">
          {{ successMsg() }}
        </div>
      }

      <!-- Error -->
      @if (error()) {
        <div class="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm mb-4">
          {{ error() }}
        </div>
      }

      <!-- Filters -->
      <div class="flex items-center gap-3 mb-4">
        <div class="flex items-center bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-1 gap-0.5">
          @for (r of roleFilters; track r) {
            <button (click)="roleFilter.set(r)"
              class="px-3 py-1.5 text-xs font-semibold rounded-lg transition-all"
              [class]="roleFilter() === r
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700'">
              {{ r }}
            </button>
          }
        </div>
      </div>

      <!-- Loading -->
      @if (loading()) {
        <div class="flex items-center justify-center py-16 text-gray-400 text-sm">
          <svg class="w-5 h-5 animate-spin mr-2" fill="none" viewBox="0 0 24 24">
            <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"/>
            <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
          </svg>
          Loading users...
        </div>
      } @else {
        <!-- Table -->
        <div class="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden">
          <table class="w-full text-sm">
            <thead>
              <tr class="border-b border-gray-100 dark:border-gray-700 bg-gray-50/50 dark:bg-gray-900/50">
                <th class="text-left px-5 py-3 font-semibold text-gray-600 dark:text-gray-300">Username</th>
                <th class="text-left px-5 py-3 font-semibold text-gray-600 dark:text-gray-300">Role</th>
                <th class="text-right px-5 py-3 font-semibold text-gray-600 dark:text-gray-300">Actions</th>
              </tr>
            </thead>
            <tbody>
              @for (member of filteredMembers(); track member.userId) {
                <tr class="border-b border-gray-50 dark:border-gray-700 hover:bg-gray-50/50 dark:hover:bg-gray-700/30 transition-colors">
                  <td class="px-5 py-3.5 text-gray-800 dark:text-gray-200 font-medium">{{ member.email }}</td>
                  <td class="px-5 py-3.5">
                    <span class="text-xs font-semibold px-2.5 py-1 rounded-full"
                      [class]="{
                        'bg-indigo-50 text-indigo-700': member.role === 'Owner',
                        'bg-emerald-50 text-emerald-700': member.role === 'Admin',
                        'bg-gray-100 text-gray-600': member.role === 'Viewer'
                      }">
                      {{ member.role }}
                    </span>
                  </td>
                  <td class="px-5 py-3.5 text-right">
                    @if (member.role !== 'Owner') {
                      <button (click)="onRemove(member)"
                        class="text-xs text-red-500 hover:text-red-700 font-medium transition-colors">
                        Remove
                      </button>
                    }
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="3" class="px-5 py-10 text-center text-gray-400">No users found</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }

    </div>
  `,
})
export class UserManagementComponent implements OnInit {
  orgId = input.required<string | null>();

  members = signal<OrgMember[]>([]);
  loading = signal(true);
  error = signal('');
  successMsg = signal('');
  roleFilter = signal<string>('All');
  roleFilters = ['All', 'Owner', 'Admin', 'Viewer'];

  showInviteForm = signal(false);
  saving = signal(false);
  inviteEmail = '';
  invitePassword = '';
  inviteRole: 'Admin' | 'Viewer' = 'Admin';

  constructor(private readonly orgsService: OrganizationsService) {}

  ngOnInit() {
    this.loadMembers();
  }

  filteredMembers() {
    const filter = this.roleFilter();
    const list = this.members();
    if (filter === 'All') return list;
    return list.filter((m) => m.role === filter);
  }

  onInvite() {
    const orgId = this.orgId();
    if (!orgId || !this.inviteEmail.trim()) return;

    this.saving.set(true);
    this.error.set('');
    this.successMsg.set('');

    const email = this.inviteEmail.trim().toLowerCase();
    const role = this.inviteRole;

    this.orgsService.addMember(orgId, {
      email,
      password: this.invitePassword,
      role,
    }).subscribe({
      next: () => {
        this.inviteEmail = '';
        this.invitePassword = '';
        this.showInviteForm.set(false);
        this.saving.set(false);
        this.successMsg.set(`User "${email}" added as ${role}`);
        setTimeout(() => this.successMsg.set(''), 4000);
        this.loadMembers();
      },
      error: (err) => {
        this.saving.set(false);
        const msg = err.error?.message;
        if (Array.isArray(msg)) {
          this.error.set(msg.join(', '));
        } else if (typeof msg === 'string') {
          this.error.set(msg);
        } else {
          this.error.set('Failed to add user. Please check the details and try again.');
        }
      },
    });
  }

  onRemove(member: OrgMember) {
    this.members.update((prev) => prev.filter((m) => m.userId !== member.userId));
  }

  private loadMembers() {
    const orgId = this.orgId();
    if (!orgId) {
      this.loading.set(false);
      return;
    }
    this.orgsService.getMembers(orgId).subscribe({
      next: (data) => {
        this.members.set(data);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Failed to load users');
        this.loading.set(false);
      },
    });
  }
}
