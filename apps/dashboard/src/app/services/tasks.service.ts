//apps/dashboard/src/app/services/tasks.service.ts
import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

export type TaskStatus = 'Todo' | 'InProgress' | 'Done';

export type Task = {
  id: string;
  organizationId: string;
  createdById: string;
  title: string;
  description: string | null;
  category: string;
  status: TaskStatus;
  order: number;
};

export type CreateTaskDto = {
  organizationId: string;
  title: string;
  description?: string | null;
  category: string;
  status?: TaskStatus;
};

export type UpdateTaskDto = Partial<Pick<Task, 'title' | 'description' | 'category' | 'status'>>;

@Injectable({ providedIn: 'root' })
export class TasksService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = 'http://localhost:3000/api/tasks';

  list(
    organizationId: string,
    filters?: { status?: string; category?: string },
  ): Observable<Task[]> {
    let params = new HttpParams().set('organizationId', organizationId);
    if (filters?.status) params = params.set('status', filters.status);
    if (filters?.category) params = params.set('category', filters.category);
    return this.http.get<Task[]>(this.baseUrl, { params });
  }

  create(dto: CreateTaskDto): Observable<Task> {
    return this.http.post<Task>(this.baseUrl, dto);
  }

  update(id: string, dto: UpdateTaskDto): Observable<Task> {
    return this.http.put<Task>(`${this.baseUrl}/${id}`, dto);
  }

  remove(id: string): Observable<{ deleted: boolean }> {
    return this.http.delete<{ deleted: boolean }>(`${this.baseUrl}/${id}`);
  }

  reorder(organizationId: string, taskIds: string[]): Observable<{ reordered: boolean }> {
    return this.http.put<{ reordered: boolean }>(
      `${this.baseUrl}/reorder/${organizationId}`,
      { taskIds },
    );
  }
}
