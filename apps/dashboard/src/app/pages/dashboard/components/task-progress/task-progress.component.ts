import { Component, input, computed } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-task-progress',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-4 mb-6">
      <!-- Progress bar row -->
      <div class="flex items-center justify-between mb-2">
        <span class="text-sm font-semibold text-gray-700 dark:text-gray-200">Task Completion</span>
        <span class="text-sm font-bold" [class]="{
          'text-emerald-600': percent() >= 75,
          'text-amber-600': percent() >= 40 && percent() < 75,
          'text-gray-500': percent() < 40
        }">{{ percent() }}%</span>
      </div>
      <div class="w-full h-2.5 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
        <div class="h-full rounded-full transition-all duration-500"
          [style.width.%]="percent()"
          [class]="{
            'bg-emerald-500': percent() >= 75,
            'bg-amber-500': percent() >= 40 && percent() < 75,
            'bg-indigo-500': percent() < 40
          }"></div>
      </div>
      <div class="flex items-center justify-between mt-2 mb-4">
        <span class="text-xs text-gray-400">{{ completed() }} of {{ total() }} tasks completed</span>
      </div>

      <!-- Bar chart -->
      @if (total() > 0) {
        <div class="border-t border-gray-100 dark:border-gray-700 pt-4">
          <span class="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-3 block">Status Breakdown</span>
          <div class="flex items-end gap-4 h-28">
            @for (bar of bars(); track bar.label) {
              <div class="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                <span class="text-xs font-bold" [style.color]="bar.color">{{ bar.count }}</span>
                <div class="w-full rounded-t-lg transition-all duration-500"
                  [style.height.%]="bar.heightPct"
                  [style.background]="bar.color"
                  [style.min-height.px]="bar.count > 0 ? 8 : 4"
                  [style.opacity]="bar.count > 0 ? 1 : 0.25">
                </div>
                <span class="text-[11px] font-medium text-gray-500 dark:text-gray-400 whitespace-nowrap">{{ bar.label }}</span>
              </div>
            }
          </div>
        </div>
      }
    </div>
  `,
})
export class TaskProgressComponent {
  total = input.required<number>();
  completed = input.required<number>();
  todoCount = input(0);
  inProgressCount = input(0);
  doneCount = input(0);

  percent = computed(() => {
    const t = this.total();
    if (t === 0) return 0;
    return Math.round((this.completed() / t) * 100);
  });

  bars = computed(() => {
    const maxCount = Math.max(this.todoCount(), this.inProgressCount(), this.doneCount(), 1);
    return [
      { label: 'To Do', count: this.todoCount(), color: '#94a3b8', heightPct: (this.todoCount() / maxCount) * 100 },
      { label: 'In Progress', count: this.inProgressCount(), color: '#6366f1', heightPct: (this.inProgressCount() / maxCount) * 100 },
      { label: 'Done', count: this.doneCount(), color: '#22c55e', heightPct: (this.doneCount() / maxCount) * 100 },
    ];
  });
}
