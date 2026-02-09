//apps/dashboard/src/app/pages/dashboard/dashboard.component.ts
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
        [currentOrgId]="auth.orgId()"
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
                [canEdit]="auth.role() !== 'Viewer'"
                (taskCreate)="onTaskCreate($event)"
                (taskUpdate)="onTaskUpdate($event)"
                (taskDelete)="onTaskDelete($event)"
                (taskDrop)="onTaskDrop($event)"
              />
            }
            @case ('users') {
              <app-user-management [orgId]="auth.orgId()" />
            }
            @case ('audit') {
              <app-audit-logs [orgId]="auth.orgId()" [role]="auth.role()" />
            }
            @case ('org-settings') {
              <app-org-settings [orgId]="auth.orgId()" />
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

  constructor(
    readonly auth: AuthService,
    private readonly tasksService: TasksService,
    private readonly orgsService: OrganizationsService,
  ) {}

  ngOnInit() {
    this.orgsService.list().subscribe({
      next: (orgs) => this.organizations.set(orgs),
    });
    this.loadTasks();
  }

  onOrgSwitch(orgId: string) {
    localStorage.setItem('jwt_org', orgId);
    this.loading.set(true);
    this.tasksService.list(orgId).subscribe({
      next: (tasks) => {
        this.allTasks.set(tasks);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  onTaskCreate(result: TaskFormResult) {
    const orgId = this.auth.orgId();
    if (!orgId) return;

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
      });
  }

  onTaskDelete(id: string) {
    this.tasksService.remove(id).subscribe({
      next: () => {
        this.allTasks.update((prev) => prev.filter((t) => t.id !== id));
      },
    });
  }

  onTaskDrop(event: { taskId: string; newStatus: TaskStatus; containerIds: string[] }) {
    this.tasksService.update(event.taskId, { status: event.newStatus }).subscribe({
      next: (updated) => {
        this.allTasks.update((prev) =>
          prev.map((t) => (t.id === updated.id ? updated : t)),
        );
      },
    });

    const orgId = this.auth.orgId();
    if (orgId) {
      this.tasksService.reorder(orgId, event.containerIds).subscribe();
    }
  }

  private loadTasks() {
    const orgId = this.auth.orgId();
    if (!orgId) {
      this.loading.set(false);
      return;
    }
    this.tasksService.list(orgId).subscribe({
      next: (tasks) => {
        this.allTasks.set(tasks);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }
}
