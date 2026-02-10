//apps/dashboard/src/app/components/task-form/task-form.component.ts
import { Component, input, output, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

export interface TaskFormData {
  title: string;
  description: string;
  category: string;
  status: string;
}

export interface TaskFormResult {
  id?: string; // present when editing
  data: TaskFormData;
}

@Component({
  selector: 'app-task-form',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    @if (visible()) {
      <div class="fixed inset-0 z-50 flex items-center justify-center p-4" (keydown.escape)="onCancel()">
        <!-- Backdrop -->
        <div class="absolute inset-0 bg-black/40 backdrop-blur-sm" (click)="onCancel()"></div>

        <!-- Dialog -->
        <div class="relative bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-md animate-in">
          <div class="px-6 pt-6 pb-2">
            <h2 class="text-lg font-bold text-gray-800 dark:text-gray-100">
              {{ editId() ? 'Edit Task' : 'New Task' }}
            </h2>
            <p class="text-sm text-gray-400 mt-0.5">
              {{ editId() ? 'Update task details' : 'Add a new task to your board' }}
            </p>
          </div>

          <!-- NOTE: prevent native submit from refreshing anything -->
          <form (submit)="$event.preventDefault()" class="px-6 pb-6 pt-4 space-y-4">
            <!-- Title -->
            <div>
              <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Title</label>
              <input
                type="text"
                [(ngModel)]="title"
                name="title"
                required
                maxlength="200"
                class="w-full px-4 py-2.5 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl text-gray-900 dark:text-gray-100 placeholder-gray-400 outline-none focus:bg-white dark:focus:bg-gray-800 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all"
                placeholder="What needs to be done?"
              />
            </div>

            <!-- Description -->
            <div>
              <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Description</label>
              <textarea
                [(ngModel)]="description"
                name="description"
                rows="3"
                class="w-full px-4 py-2.5 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl text-gray-900 dark:text-gray-100 placeholder-gray-400 outline-none focus:bg-white dark:focus:bg-gray-800 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all resize-none"
                placeholder="Optional details..."
              ></textarea>
            </div>

            <!-- Category & Status row -->
            <div class="grid grid-cols-2 gap-3">
              <div>
                <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Category</label>
                <select
                  [(ngModel)]="category"
                  name="category"
                  class="w-full px-4 py-2.5 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl text-gray-700 dark:text-gray-200 outline-none focus:border-indigo-500 transition-all"
                >
                  <option value="Work">Work</option>
                  <option value="Personal">Personal</option>
                </select>
              </div>

              <div>
                <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Status</label>
                <select
                  [(ngModel)]="status"
                  name="status"
                  class="w-full px-4 py-2.5 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl text-gray-700 dark:text-gray-200 outline-none focus:border-indigo-500 transition-all"
                >
                  <option value="Todo">To Do</option>
                  <option value="InProgress">In Progress</option>
                  <option value="Done">Done</option>
                </select>
              </div>
            </div>

            <!-- Actions -->
            <div class="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                (click)="onCancel()"
                class="px-5 py-2.5 text-sm font-medium text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-xl transition-colors"
              >
                Cancel
              </button>

              <!-- ✅ Explicit click handler (no reliance on ngSubmit) -->
              <button
                type="button"
                (click)="onSave()"
                [disabled]="!title.trim()"
                class="px-5 py-2.5 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {{ editId() ? 'Save Changes' : 'Create Task' }}
              </button>
            </div>
          </form>
        </div>
      </div>
    }
  `,
  styles: [`
    .animate-in {
      animation: slideUp 0.2s ease-out;
    }
    @keyframes slideUp {
      from { opacity: 0; transform: translateY(12px) scale(0.98); }
      to   { opacity: 1; transform: translateY(0) scale(1); }
    }
  `],
})
export class TaskFormComponent {
  visible = input(false);
  editId = input<string | null>(null);
  initialData = input<TaskFormData | null>(null);

  save = output<TaskFormResult>();
  cancel = output<void>();

  title = '';
  description = '';
  category = 'Work';
  status = 'Todo';

  constructor() {
    effect(() => {
      const data = this.initialData();
      if (data) {
        this.title = data.title;
        this.description = data.description;
        this.category = data.category;
        this.status = data.status;
      } else {
        this.resetForm();
      }
    });
  }

  onSave() {
    if (!this.title.trim()) return;

    this.save.emit({
      id: this.editId() ?? undefined,
      data: {
        title: this.title.trim(),
        description: this.description.trim(),
        category: this.category,
        status: this.status,
      },
    });

    this.resetForm();
  }

  onCancel() {
    this.cancel.emit();
    this.resetForm();
  }

  private resetForm() {
    this.title = '';
    this.description = '';
    this.category = 'Work';
    this.status = 'Todo';
  }
}