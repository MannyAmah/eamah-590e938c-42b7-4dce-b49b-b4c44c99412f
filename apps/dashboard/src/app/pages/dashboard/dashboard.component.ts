// apps/dashboard/src/app/pages/dashboard/dashboard.component.ts
import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../services/auth.service';
import { TasksService, Task, TaskStatus } from '../../services/tasks.service';
import { OrganizationsService, Org } from '../../services/organizations.service';
import { HeaderComponent } from '../../components/header/header.component';
import { TaskFormResult } from '../../components/task-form/task-form.component';
import { SidebarComponent, DashboardTab } from './components/sidebar/sidebar.component';
import { TaskPanelComponent } from './components/task-panel/task-panel.component';
import { UserManagementComponent } from './components/user-management/user-management.component';
import { AuditLogsComponent } from './components/audit-logs/audit-logs.component';
import { OrgSettingsComponent } from './components/org-settings/org-settings.component';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    HeaderComponent,
    SidebarComponent,
    TaskPanelComponent,
    UserManagementComponent,
    AuditLogsComponent,
    OrgSettingsComponent,
  ],
  template: `
    <div class="min-h-screen bg-gray-50 dark:bg-gray-950">
      <!-- Header -->
      <app-header
        [organizations]="organizations()"
        [currentOrgId]="currentOrgId()"
        [userEmail]="auth.user()?.email ?? null"
        [role]="auth.role()"
        (orgChanged)="onOrgSwitch($event)"
        (logout)="auth.logout()"
      />

      <!-- Sidebar -->
      <app-sidebar
        [role]="auth.role()"
        [activeTab]="activeTab()"
        (tabChanged)="activeTab.set($event)"
      />

      <!-- Main Content (offset for sidebar) -->
      <main class="md:ml-60 pt-4 px-4 sm:px-6 pb-8">
        <div class="max-w-6xl mx-auto">
          @switch (activeTab()) {
            @case ('tasks') {
              <app-task-panel
                [tasks]="allTasks()"
                [loading]="loading()"
                [canEdit]="auth.role() !== 'Viewer' && !!currentOrgId()"
                (taskCreate)="onTaskCreate($event)"
                (taskUpdate)="onTaskUpdate($event)"
                (taskDelete)="onTaskDelete($event)"
                (taskDrop)="onTaskDrop($event)"
              />
            }
            @case ('users') {
              <app-user-management [orgId]="currentOrgId()" />
            }
            @case ('audit') {
              <app-audit-logs [orgId]="currentOrgId()" [role]="auth.role()" />
            }
            @case ('org-settings') {
              <app-org-settings [orgId]="currentOrgId()" />
            }
          }
        </div>
      </main>
    </div>
  `,
})
export class DashboardComponent implements OnInit {
  organizations = signal<Org[]>([]);
  allTasks = signal<Task[]>([]);
  loading = signal(true);
  activeTab = signal<DashboardTab>('tasks');

  // ✅ single source of truth for org selection inside the dashboard
  currentOrgId = signal<string | null>(null);

  constructor(
    readonly auth: AuthService,
    private readonly tasksService: TasksService,
    private readonly orgsService: OrganizationsService,
  ) {}

  ngOnInit() {
    // restore org from storage if present
    const storedOrg = localStorage.getItem('jwt_org');
    this.currentOrgId.set(storedOrg || this.auth.orgId() || null);

    this.orgsService.list().subscribe({
      next: (orgs) => {
        this.organizations.set(orgs);

        // ✅ ensure we always have a valid org selected
        const curr = this.currentOrgId();
        const exists = curr && orgs.some((o) => o.id === curr);

        if (!exists) {
          const first = orgs[0]?.id ?? null;
          this.currentOrgId.set(first);
          if (first) localStorage.setItem('jwt_org', first);
        }

        this.loadTasks();
      },
      error: (err) => {
        console.error('[Dashboard] Failed to load orgs', err);
        this.loading.set(false);
      },
    });
  }

  onOrgSwitch(orgId: string) {
    localStorage.setItem('jwt_org', orgId);
    this.currentOrgId.set(orgId);

    this.loading.set(true);
    this.tasksService.list(orgId).subscribe({
      next: (tasks) => {
        this.allTasks.set(tasks);
        this.loading.set(false);
      },
      error: (err) => {
        console.error('[Dashboard] Failed to load tasks for org', orgId, err);
        this.loading.set(false);
      },
    });
  }

  onTaskCreate(result: TaskFormResult) {
    const orgId = this.currentOrgId();
    if (!orgId) {
      console.warn('[Dashboard] Create task blocked: no organization selected');
      return;
    }

    this.tasksService
      .create({
        organizationId: orgId,
        title: result.data.title,
        description: result.data.description || undefined,
        category: result.data.category,
        status: result.data.status as TaskStatus,
      })
      .subscribe({
        next: (task) => {
          this.allTasks.update((prev) => [...prev, task]);
        },
        error: (err) => {
          console.error('[Dashboard] Create task failed', err);
        },
      });
  }

  onTaskUpdate(result: TaskFormResult) {
    if (!result.id) return;

    this.tasksService
      .update(result.id, { ...result.data, status: result.data.status as TaskStatus })
      .subscribe({
        next: (updated) => {
          this.allTasks.update((prev) =>
            prev.map((t) => (t.id === updated.id ? updated : t)),
          );
        },
        error: (err) => console.error('[Dashboard] Update task failed', err),
      });
  }

  onTaskDelete(id: string) {
    this.tasksService.remove(id).subscribe({
      next: () => {
        this.allTasks.update((prev) => prev.filter((t) => t.id !== id));
      },
      error: (err) => console.error('[Dashboard] Delete task failed', err),
    });
  }

  onTaskDrop(event: { taskId: string; newStatus: TaskStatus; containerIds: string[] }) {
    this.tasksService.update(event.taskId, { status: event.newStatus }).subscribe({
      next: (updated) => {
        this.allTasks.update((prev) =>
          prev.map((t) => (t.id === updated.id ? updated : t)),
        );
      },
      error: (err) => console.error('[Dashboard] Drop update failed', err),
    });

    const orgId = this.currentOrgId();
    if (orgId) {
      this.tasksService.reorder(orgId, event.containerIds).subscribe({
        error: (err) => console.error('[Dashboard] Reorder failed', err),
      });
    }
  }

  private loadTasks() {
    const orgId = this.currentOrgId();
    if (!orgId) {
      this.loading.set(false);
      return;
    }

    this.tasksService.list(orgId).subscribe({
      next: (tasks) => {
        this.allTasks.set(tasks);
        this.loading.set(false);
      },
      error: (err) => {
        console.error('[Dashboard] Load tasks failed', err);
        this.loading.set(false);
      },
    });
  }
}