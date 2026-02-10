//apps/dashboard/src/app/pages/dashboard/components/task-panel/task-panel.component.ts
import { Component, HostListener, input, output, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  CdkDragDrop,
  CdkDropList,
  CdkDrag,
  CdkDropListGroup,
  CdkDragPlaceholder,
  moveItemInArray,
  transferArrayItem,
} from '@angular/cdk/drag-drop';
import { TaskCardComponent, TaskVM } from '../../../../components/task-card/task-card.component';
import {
  TaskFormComponent,
  TaskFormResult,
  TaskFormData,
} from '../../../../components/task-form/task-form.component';
import { TaskProgressComponent } from '../task-progress/task-progress.component';
import { signal } from '@angular/core';
import { TaskStatus } from '../../../../services/tasks.service';

type CategoryFilter = 'All' | 'Work' | 'Personal';

@Component({
  selector: 'app-task-panel',
  standalone: true,
  imports: [
    CommonModule,
    CdkDropListGroup,
    CdkDropList,
    CdkDrag,
    CdkDragPlaceholder,
    TaskCardComponent,
    TaskFormComponent,
    TaskProgressComponent,
  ],
  template: `
    <!-- Progress Bar + Chart -->
    <app-task-progress
      [total]="tasks().length"
      [completed]="completedCount()"
      [todoCount]="todoCount()"
      [inProgressCount]="inProgressCount()"
      [doneCount]="completedCount()"
    />

    <!-- Toolbar -->
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
      <div>
        <h2 class="text-xl font-bold text-gray-800 dark:text-gray-100">Task Board</h2>
        <p class="text-sm text-gray-400 mt-0.5">
          {{ filteredTasks().length }} task{{ filteredTasks().length === 1 ? '' : 's' }}
          @if (categoryFilter() !== 'All') {
            <span> in {{ categoryFilter() }}</span>
          }
        </p>
      </div>

      <div class="flex items-center gap-3 flex-wrap">
        <!-- Category filter pills -->
        <div class="flex items-center bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-1 gap-0.5">
          @for (cat of categories; track cat; let i = $index) {
            <button (click)="categoryFilter.set(cat)"
              class="px-3 py-1.5 text-xs font-semibold rounded-lg transition-all"
              [class]="categoryFilter() === cat
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700'">
              {{ cat }}
              <span class="ml-1 text-[10px] opacity-60">{{ i + 1 }}</span>
            </button>
          }
        </div>

        <!-- Keyboard help button -->
        <button (click)="showShortcuts.set(!showShortcuts())"
          class="p-2 rounded-lg text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
          title="Keyboard shortcuts (?)">
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
              d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
          </svg>
        </button>

        <!-- New Task button -->
        @if (canEdit()) {
          <button (click)="openNewTask()"
            class="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 text-white text-sm font-semibold rounded-xl hover:bg-indigo-700 active:scale-[0.98] transition-all shadow-sm">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"/>
            </svg>
            New Task
            <kbd class="ml-1 text-[10px] bg-indigo-500 px-1.5 py-0.5 rounded font-mono">N</kbd>
          </button>
        }
      </div>
    </div>

    <!-- Keyboard Shortcuts Help -->
    @if (showShortcuts()) {
      <div class="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-5 mb-6 animate-in">
        <div class="flex items-center justify-between mb-3">
          <h3 class="text-sm font-bold text-gray-700 dark:text-gray-200">Keyboard Shortcuts</h3>
          <button (click)="showShortcuts.set(false)"
            class="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/>
            </svg>
          </button>
        </div>
        <div class="grid grid-cols-2 sm:grid-cols-3 gap-3">
          @for (shortcut of shortcuts; track shortcut.key) {
            <div class="flex items-center gap-2.5">
              <kbd class="inline-flex items-center justify-center min-w-[28px] h-7 px-2 bg-gray-100 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-md text-xs font-mono font-semibold text-gray-600 dark:text-gray-300">
                {{ shortcut.key }}
              </kbd>
              <span class="text-xs text-gray-500 dark:text-gray-400">{{ shortcut.label }}</span>
            </div>
          }
        </div>
      </div>
    }

    <!-- Loading State -->
    @if (loading()) {
      <div class="flex items-center justify-center py-20">
        <div class="flex items-center gap-3 text-gray-400">
          <svg class="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
            <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"/>
            <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
          </svg>
          Loading tasks...
        </div>
      </div>
    } @else {
      <!-- Kanban Board -->
      <div class="grid grid-cols-1 md:grid-cols-3 gap-5" cdkDropListGroup>
        @for (col of columns; track col.status) {
          <div class="flex flex-col min-h-[300px]">
            <!-- Column Header -->
            <div class="flex items-center gap-2 mb-3 px-1">
              <div class="w-2.5 h-2.5 rounded-full" [style.background]="col.color"></div>
              <h3 class="text-sm font-bold text-gray-700 dark:text-gray-200">{{ col.label }}</h3>
              <span class="text-xs font-medium text-gray-400 bg-gray-100 dark:bg-gray-800 px-2 py-0.5 rounded-full ml-1">
                {{ getColumnTasks(col.status).length }}
              </span>
            </div>

            <!-- Drop Zone -->
            <div
              cdkDropList
              [cdkDropListData]="getColumnTasks(col.status)"
              [id]="col.status"
              [cdkDropListConnectedTo]="connectedLists"
              [cdkDropListDisabled]="!canEdit()"
              (cdkDropListDropped)="onDrop($event)"
              class="flex-1 space-y-3 p-2 rounded-xl border-2 border-dashed transition-colors min-h-[200px]"
              [class]="getColumnTasks(col.status).length === 0
                ? 'border-gray-200 dark:border-gray-700 bg-gray-50/50 dark:bg-gray-800/30'
                : 'border-transparent bg-transparent'">

              @for (task of getColumnTasks(col.status); track task.id) {
                <div cdkDrag [cdkDragData]="task" [cdkDragDisabled]="!canEdit()">
                  <div *cdkDragPlaceholder
                    class="bg-indigo-50 border-2 border-dashed border-indigo-300 rounded-xl h-[80px]"></div>
                  <app-task-card
                    [task]="task"
                    [canEdit]="canEdit()"
                    (edit)="openEditTask($event)"
                    (delete)="taskDelete.emit($event)"
                  />
                </div>
              } @empty {
                <div class="flex items-center justify-center h-full text-gray-300 text-sm py-8">
                  <span>No tasks</span>
                </div>
              }
            </div>
          </div>
        }
      </div>
    }

    <!-- Task Form Modal -->
    <app-task-form
      [visible]="formVisible()"
      [editId]="formEditId()"
      [initialData]="formInitialData()"
      (save)="onFormSave($event)"
      (cancel)="closeForm()"
    />
  `,
  styles: [`
    .animate-in {
      animation: fadeIn 0.15s ease-out;
    }
    @keyframes fadeIn {
      from { opacity: 0; transform: translateY(-4px); }
      to   { opacity: 1; transform: translateY(0); }
    }
  `],
})
export class TaskPanelComponent {
  tasks = input.required<TaskVM[]>();
  loading = input(false);
  canEdit = input(true);

  taskCreate = output<TaskFormResult>();
  taskUpdate = output<TaskFormResult>();
  taskDelete = output<string>();
  taskDrop = output<{ taskId: string; newStatus: TaskStatus; containerIds: string[] }>();

  categories: CategoryFilter[] = ['All', 'Work', 'Personal'];
  columns = [
    { status: 'Todo' as TaskStatus, label: 'To Do', color: '#94a3b8' },
    { status: 'InProgress' as TaskStatus, label: 'In Progress', color: '#6366f1' },
    { status: 'Done' as TaskStatus, label: 'Done', color: '#22c55e' },
  ];
  connectedLists = ['Todo', 'InProgress', 'Done'];

  shortcuts = [
    { key: 'N', label: 'New task' },
    { key: '1', label: 'All tasks' },
    { key: '2', label: 'Work only' },
    { key: '3', label: 'Personal only' },
    { key: 'Esc', label: 'Close modal' },
    { key: '?', label: 'Toggle shortcuts' },
  ];

  categoryFilter = signal<CategoryFilter>('All');
  formVisible = signal(false);
  formEditId = signal<string | null>(null);
  formInitialData = signal<TaskFormData | null>(null);
  showShortcuts = signal(false);

  filteredTasks = computed(() => {
    const tasks = this.tasks();
    const cat = this.categoryFilter();
    if (cat === 'All') return tasks;
    return tasks.filter((t) => t.category === cat);
  });

  todoCount = computed(() =>
    this.tasks().filter((t) => t.status === 'Todo').length
  );

  inProgressCount = computed(() =>
    this.tasks().filter((t) => t.status === 'InProgress').length
  );

  completedCount = computed(() =>
    this.tasks().filter((t) => t.status === 'Done').length
  );

  @HostListener('document:keydown', ['$event'])
  onKeydown(event: KeyboardEvent) {
    const tag = (event.target as HTMLElement)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

    switch (event.key) {
      case 'n':
      case 'N':
        if (this.canEdit() && !this.formVisible()) {
          event.preventDefault();
          this.openNewTask();
        }
        break;
      case '1':
        this.categoryFilter.set('All');
        break;
      case '2':
        this.categoryFilter.set('Work');
        break;
      case '3':
        this.categoryFilter.set('Personal');
        break;
      case 'Escape':
        if (this.showShortcuts()) {
          this.showShortcuts.set(false);
        } else if (this.formVisible()) {
          this.closeForm();
        }
        break;
      case '?':
        this.showShortcuts.set(!this.showShortcuts());
        break;
    }
  }

  getColumnTasks(status: TaskStatus): TaskVM[] {
    return this.filteredTasks()
      .filter((t) => t.status === status)
      .sort((a, b) => a.order - b.order);
  }

  onDrop(event: CdkDragDrop<TaskVM[]>) {
    if (event.previousContainer === event.container) {
      moveItemInArray(event.container.data, event.previousIndex, event.currentIndex);
    } else {
      const task = event.previousContainer.data[event.previousIndex];
      const newStatus = event.container.id as TaskStatus;

      transferArrayItem(
        event.previousContainer.data,
        event.container.data,
        event.previousIndex,
        event.currentIndex,
      );

      this.taskDrop.emit({
        taskId: task.id,
        newStatus,
        containerIds: event.container.data.map((t) => t.id),
      });
    }
  }

  openNewTask() {
    this.formEditId.set(null);
    this.formInitialData.set(null);
    this.formVisible.set(true);
  }

  openEditTask(task: TaskVM) {
    this.formEditId.set(task.id);
    this.formInitialData.set({
      title: task.title,
      description: task.description ?? '',
      category: task.category,
      status: task.status,
    });
    this.formVisible.set(true);
  }

  onFormSave(result: TaskFormResult) {
    this.closeForm();
    if (result.id) {
      this.taskUpdate.emit(result);
    } else {
      this.taskCreate.emit(result);
    }
  }

  closeForm() {
    this.formVisible.set(false);
    this.formEditId.set(null);
    this.formInitialData.set(null);
  }
}
