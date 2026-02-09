import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

export type AuditEntry = {
  id: string;
  actorId: string;
  organizationId: string | null;
  method: string;
  path: string;
  createdAt: string;
};

@Injectable({ providedIn: 'root' })
export class AuditLogService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = 'http://localhost:3000/api/audit-log';

  list(organizationId: string): Observable<AuditEntry[]> {
    const params = new HttpParams().set('organizationId', organizationId);
    return this.http.get<AuditEntry[]>(this.baseUrl, { params });
  }

  clear(organizationId: string): Observable<{ deleted: number }> {
    const params = new HttpParams().set('organizationId', organizationId);
    return this.http.delete<{ deleted: number }>(this.baseUrl, { params });
  }
}
