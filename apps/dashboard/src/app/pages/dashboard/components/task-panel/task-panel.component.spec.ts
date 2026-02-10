//apps/dashboard/src/app/pages/dashboard/components/task-panel/task-panel.component.spec.ts
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Component, signal } from '@angular/core';
import { By } from '@angular/platform-browser';

import { TaskPanelComponent } from './task-panel.component';
import { TaskVM } from '../../../../components/task-card/task-card.component';
import { TaskFormResult } from '../../../../components/task-form/task-form.component';

@Component({
  standalone: true,
  imports: [TaskPanelComponent],
  template: `
    <app-task-panel
      [tasks]="tasks()"
      [loading]="false"
      [canEdit]="canEdit()"
    />
  `,
})
class TestHostComponent {
  tasks = signal<TaskVM[]>([]);
  canEdit = signal(true);
}

describe('TaskPanelComponent', () => {
  let fixture: ComponentFixture<TestHostComponent>;
  let host: TestHostComponent;
  let panel: TaskPanelComponent;

  const mockTasks: TaskVM[] = [
    {
      id: '1',
      title: 'Work Task 1',
      description: '',
      category: 'Work',
      status: 'Todo',
      order: 0,
      createdById: 'u1',
      organizationId: 'org1',
    },
    {
      id: '2',
      title: 'Personal Task 1',
      description: '',
      category: 'Personal',
      status: 'InProgress',
      order: 1,
      createdById: 'u1',
      organizationId: 'org1',
    },
    {
      id: '3',
      title: 'Work Task 2',
      description: '',
      category: 'Work',
      status: 'Done',
      order: 2,
      createdById: 'u2',
      organizationId: 'org1',
    },
    {
      id: '4',
      title: 'Personal Task 2',
      description: null,
      category: 'Personal',
      status: 'Todo',
      order: 3,
      createdById: 'u2',
      organizationId: 'org1',
    },
  ];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TestHostComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(TestHostComponent);
    host = fixture.componentInstance;

    host.tasks.set(mockTasks);
    fixture.detectChanges();

    panel = fixture.debugElement.query(By.directive(TaskPanelComponent)).componentInstance;
  });

  describe('computed signals', () => {
    it('should calculate todoCount correctly', () => {
      expect(panel.todoCount()).toBe(2);
    });

    it('should calculate inProgressCount correctly', () => {
      expect(panel.inProgressCount()).toBe(1);
    });

    it('should calculate completedCount correctly', () => {
      expect(panel.completedCount()).toBe(1);
    });

    it('should return all tasks when category filter is All', () => {
      panel.categoryFilter.set('All');
      expect(panel.filteredTasks().length).toBe(4);
    });

    it('should filter by Work category', () => {
      panel.categoryFilter.set('Work');
      const filtered = panel.filteredTasks();
      expect(filtered.length).toBe(2);
      expect(filtered.every((t) => t.category === 'Work')).toBe(true);
    });

    it('should filter by Personal category', () => {
      panel.categoryFilter.set('Personal');
      const filtered = panel.filteredTasks();
      expect(filtered.length).toBe(2);
      expect(filtered.every((t) => t.category === 'Personal')).toBe(true);
    });
  });

  describe('getColumnTasks', () => {
    it('should return tasks for Todo column sorted by order', () => {
      panel.categoryFilter.set('All');
      const todoTasks = panel.getColumnTasks('Todo');
      expect(todoTasks.length).toBe(2);
      expect(todoTasks[0].order).toBeLessThanOrEqual(todoTasks[1].order);
    });

    it('should return tasks for InProgress column', () => {
      panel.categoryFilter.set('All');
      const ipTasks = panel.getColumnTasks('InProgress');
      expect(ipTasks.length).toBe(1);
      expect(ipTasks[0].title).toBe('Personal Task 1');
    });

    it('should return tasks for Done column', () => {
      panel.categoryFilter.set('All');
      const doneTasks = panel.getColumnTasks('Done');
      expect(doneTasks.length).toBe(1);
      expect(doneTasks[0].title).toBe('Work Task 2');
    });

    it('should respect category filter in column tasks', () => {
      panel.categoryFilter.set('Work');
      const todoTasks = panel.getColumnTasks('Todo');
      expect(todoTasks.length).toBe(1);
      expect(todoTasks[0].title).toBe('Work Task 1');
    });
  });

  describe('keyboard shortcuts', () => {
    function pressKey(key: string) {
      const event = new KeyboardEvent('keydown', { key });
      document.dispatchEvent(event);
      fixture.detectChanges();
    }

    it('should switch to All filter on key "1"', () => {
      panel.categoryFilter.set('Work');
      pressKey('1');
      expect(panel.categoryFilter()).toBe('All');
    });

    it('should switch to Work filter on key "2"', () => {
      pressKey('2');
      expect(panel.categoryFilter()).toBe('Work');
    });

    it('should switch to Personal filter on key "3"', () => {
      pressKey('3');
      expect(panel.categoryFilter()).toBe('Personal');
    });

    it('should toggle shortcuts panel on key "?"', () => {
      expect(panel.showShortcuts()).toBe(false);
      pressKey('?');
      expect(panel.showShortcuts()).toBe(true);
      pressKey('?');
      expect(panel.showShortcuts()).toBe(false);
    });

    it('should open new task form on key "N" when canEdit is true', () => {
      expect(panel.formVisible()).toBe(false);
      pressKey('N');
      expect(panel.formVisible()).toBe(true);
    });

    it('should close shortcuts panel on Escape', () => {
      panel.showShortcuts.set(true);
      pressKey('Escape');
      expect(panel.showShortcuts()).toBe(false);
    });

    it('should close form on Escape when form is open', () => {
      panel.formVisible.set(true);
      pressKey('Escape');
      expect(panel.formVisible()).toBe(false);
    });
  });

  describe('form management', () => {
    it('openNewTask should set formVisible and clear edit data', () => {
      panel.openNewTask();
      expect(panel.formVisible()).toBe(true);
      expect(panel.formEditId()).toBeNull();
      expect(panel.formInitialData()).toBeNull();
    });

    it('openEditTask should set formVisible with task data', () => {
      panel.openEditTask(mockTasks[0]);
      expect(panel.formVisible()).toBe(true);
      expect(panel.formEditId()).toBe('1');
      expect(panel.formInitialData()?.title).toBe('Work Task 1');
    });

    it('closeForm should reset all form state', () => {
      panel.openEditTask(mockTasks[0]);
      panel.closeForm();
      expect(panel.formVisible()).toBe(false);
      expect(panel.formEditId()).toBeNull();
      expect(panel.formInitialData()).toBeNull();
    });
  });

  describe('onFormSave', () => {
    it('should emit taskCreate for new tasks (no id)', () => {
      const createSpy = jest.fn();
      panel.taskCreate.subscribe(createSpy);

      const payload: TaskFormResult = {
        data: {
          title: 'New Task',
          description: '',
          category: 'Work',
          status: 'Todo',
        },
      };

      panel.onFormSave(payload);

      expect(createSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ title: 'New Task' }),
        }),
      );
    });

    it('should emit taskUpdate for existing tasks (has id)', () => {
      const updateSpy = jest.fn();
      panel.taskUpdate.subscribe(updateSpy);

      const payload: TaskFormResult = {
        id: '1',
        data: {
          title: 'Updated Task',
          description: '',
          category: 'Work',
          status: 'Todo',
        },
      };

      panel.onFormSave(payload);

      expect(updateSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          id: '1',
          data: expect.objectContaining({ title: 'Updated Task' }),
        }),
      );
    });

    it('should close form after save', () => {
      panel.formVisible.set(true);

      panel.onFormSave({
        data: {
          title: 'Task',
          description: '',
          category: 'Work',
          status: 'Todo',
        },
      });

      expect(panel.formVisible()).toBe(false);
    });
  });
});