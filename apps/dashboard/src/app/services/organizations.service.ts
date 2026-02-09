import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export type Org = {
  id: string;
  name: string;
  parentId?: string | null;
};

export type CreateOrgDto = {
  name: string;
  parentId?: string | null;
};

export type AddMemberDto = {
  email: string;
  password: string;
  role: 'Owner' | 'Admin' | 'Viewer';
};

export type OrgMember = {
  userId: string;
  email: string;
  role: string;
};

@Injectable({ providedIn: 'root' })
export class OrganizationsService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = 'http://localhost:3000/api/organizations';

  list(): Observable<Org[]> {
    return this.http.get<Org[]>(this.baseUrl);
  }

  create(dto: CreateOrgDto): Observable<Org> {
    return this.http.post<Org>(this.baseUrl, dto);
  }

  addMember(organizationId: string, dto: AddMemberDto): Observable<OrgMember> {
    return this.http.post<OrgMember>(
      `${this.baseUrl}/${organizationId}/members`,
      dto,
    );
  }

  getMembers(organizationId: string): Observable<OrgMember[]> {
    return this.http.get<OrgMember[]>(`${this.baseUrl}/${organizationId}/members`);
  }
}
