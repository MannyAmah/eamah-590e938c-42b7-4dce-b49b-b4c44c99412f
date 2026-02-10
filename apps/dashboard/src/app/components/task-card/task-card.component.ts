//apps/dashboard/src/app/components/task-card/task-card.component.ts
import { Component, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';

export interface TaskVM {
  id: string;
  title: string;
  description: string | null;
  category : string;
  status: string;
  order: number;
  createdById: string;
  organizationId: string;
}

@Component({
  selector: 'app-task-card',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="group bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4 shadow-sm hover:shadow-md transition-all cursor-grab active:cursor-grabbing">
      <!-- Top row: category + actions -->
      <div class="flex items-center justify-between mb-2">
        <span class="text-[11px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full"
          [class]="task().category === 'Work'
            ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400'
            : 'bg-amber-50 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400'">
          {{ task().category }}
        </span>
        @if (canEdit()) {
          <div class="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
            <button (click)="edit.emit(task()); $event.stopPropagation()"
              class="p-1 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-400 hover:text-indigo-600 transition-colors"
              title="Edit">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                  d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/>
              </svg>
            </button>
            <button (click)="delete.emit(task().id); $event.stopPropagation()"
              class="p-1 rounded-md hover:bg-red-50 text-gray-400 hover:text-red-500 transition-colors"
              title="Delete">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                  d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/>
              </svg>
            </button>
          </div>
        }
      </div>

      <!-- Title -->
      <h4 class="text-sm font-semibold text-gray-800 dark:text-gray-100 leading-snug mb-1"
        [class.line-through]="task().status === 'Done'"
        [class.text-gray-400]="task().status === 'Done'">
        {{ task().title }}
      </h4>

      <!-- Description -->
      @if (task().description) {
        <p class="text-xs text-gray-400 line-clamp-2 leading-relaxed">
          {{ task().description }}
        </p>
      }
    </div>
  `,
})
export class TaskCardComponent {
  task = input.required<TaskVM>();
  canEdit = input(true);

  edit = output<TaskVM>();
  delete = output<string>();
}
