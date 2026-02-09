import { Component, OnInit, input, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuditLogService, AuditEntry } from '../../../../services/audit-log.service';

@Component({
  selector: 'app-audit-logs',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div>
      <div class="flex items-center justify-between mb-6">
        <div>
          <h2 class="text-xl font-bold text-gray-800 dark:text-gray-100">Audit Logs</h2>
          <p class="text-sm text-gray-400 mt-0.5">Track all actions performed in your organization</p>
        </div>
        @if (role() === 'Owner' && entries().length > 0) {
          <button (click)="onClearLogs()"
            class="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg transition-all"
            [class]="confirmingClear()
              ? 'bg-red-600 text-white hover:bg-red-700'
              : 'bg-white border border-gray-200 text-gray-600 hover:bg-red-50 hover:text-red-600 hover:border-red-200'">
            <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/>
            </svg>
            {{ confirmingClear() ? 'Confirm Clear All' : 'Clear Logs' }}
          </button>
        }
      </div>

      <!-- Filters -->
      <div class="flex flex-col sm:flex-row items-start sm:items-center gap-3 mb-4">
        <!-- Method filter pills -->
        <div class="flex items-center bg-white border border-gray-200 rounded-xl p-1 gap-0.5">
          @for (m of methodFilters; track m) {
            <button (click)="methodFilter.set(m)"
              class="px-3 py-1.5 text-xs font-semibold rounded-lg transition-all"
              [class]="methodFilter() === m
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'">
              {{ m }}
            </button>
          }
        </div>

        <!-- Search -->
        <div class="relative">
          <svg class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/>
          </svg>
          <input type="text" placeholder="Filter by path..."
            [ngModel]="searchQuery()"
            (ngModelChange)="searchQuery.set($event)"
            class="pl-9 pr-4 py-2 text-sm border border-gray-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400 w-56" />
        </div>
      </div>

      <!-- Loading -->
      @if (loading()) {
        <div class="flex items-center justify-center py-16 text-gray-400 text-sm">
          <svg class="w-5 h-5 animate-spin mr-2" fill="none" viewBox="0 0 24 24">
            <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"/>
            <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
          </svg>
          Loading audit logs...
        </div>
      } @else {
        <!-- Table -->
        <div class="bg-white border border-gray-200 rounded-xl overflow-hidden">
          <table class="w-full text-sm">
            <thead>
              <tr class="border-b border-gray-100 bg-gray-50/50">
                <th class="text-left px-5 py-3 font-semibold text-gray-600">Timestamp</th>
                <th class="text-left px-5 py-3 font-semibold text-gray-600">Method</th>
                <th class="text-left px-5 py-3 font-semibold text-gray-600">Path</th>
                <th class="text-left px-5 py-3 font-semibold text-gray-600">Actor</th>
              </tr>
            </thead>
            <tbody>
              @for (entry of filteredEntries(); track entry.id) {
                <tr class="border-b border-gray-50 hover:bg-gray-50/50 transition-colors">
                  <td class="px-5 py-3.5 text-gray-500 text-xs whitespace-nowrap">
                    {{ formatDate(entry.createdAt) }}
                  </td>
                  <td class="px-5 py-3.5">
                    <span class="text-xs font-semibold px-2.5 py-1 rounded-full"
                      [class]="{
                        'bg-emerald-50 text-emerald-700': entry.method === 'GET',
                        'bg-blue-50 text-blue-700': entry.method === 'POST',
                        'bg-amber-50 text-amber-700': entry.method === 'PUT',
                        'bg-red-50 text-red-700': entry.method === 'DELETE'
                      }">
                      {{ entry.method }}
                    </span>
                  </td>
                  <td class="px-5 py-3.5 text-gray-800 font-mono text-xs">{{ entry.path }}</td>
                  <td class="px-5 py-3.5 text-gray-500 text-xs font-mono">{{ entry.actorId | slice:0:8 }}...</td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="4" class="px-5 py-10 text-center text-gray-400">No audit logs found</td>
                </tr>
              }
            </tbody>
          </table>
        </div>

        <!-- Count -->
        <div class="mt-3 text-xs text-gray-400 text-right">
          {{ filteredEntries().length }} of {{ entries().length }} entries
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
export class AuditLogsComponent implements OnInit {
  orgId = input.required<string | null>();
  role = input<string | null>(null);

  entries = signal<AuditEntry[]>([]);
  loading = signal(true);
  error = signal('');
  methodFilter = signal<string>('All');
  searchQuery = signal('');
  confirmingClear = signal(false);
  methodFilters = ['All', 'GET', 'POST', 'PUT', 'DELETE'];

  constructor(private readonly auditService: AuditLogService) {}

  ngOnInit() {
    this.loadEntries();
  }

  filteredEntries = computed(() => {
    let list = this.entries();
    const method = this.methodFilter();
    const query = this.searchQuery().toLowerCase();

    if (method !== 'All') {
      list = list.filter((e) => e.method === method);
    }
    if (query) {
      list = list.filter((e) => e.path.toLowerCase().includes(query));
    }
    return list;
  });

  formatDate(iso: string): string {
    const d = new Date(iso);
    return d.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  }

  onClearLogs() {
    if (!this.confirmingClear()) {
      this.confirmingClear.set(true);
      setTimeout(() => this.confirmingClear.set(false), 3000);
      return;
    }

    const orgId = this.orgId();
    if (!orgId) return;

    this.auditService.clear(orgId).subscribe({
      next: () => {
        this.entries.set([]);
        this.confirmingClear.set(false);
      },
      error: () => {
        this.error.set('Failed to clear audit logs');
        this.confirmingClear.set(false);
      },
    });
  }

  private loadEntries() {
    const orgId = this.orgId();
    if (!orgId) {
      this.loading.set(false);
      return;
    }
    this.auditService.list(orgId).subscribe({
      next: (data) => {
        this.entries.set(data);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Failed to load audit logs');
        this.loading.set(false);
      },
    });
  }
}
