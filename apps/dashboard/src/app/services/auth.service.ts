import { Injectable, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { tap } from 'rxjs';

export interface AuthUser {
  id: string;
  email: string;
}

export type Role = 'Owner' | 'Admin' | 'Viewer';

export interface RegisterResponse {
  message: string;
  user: AuthUser;
  org: { id: string; name: string };
  role: Role;
  verificationToken: string; // DEV only (demo)
  verificationTokenExpiresAt: string;
}

export interface VerifyResponse {
  message: string;
}

export interface LoginResponse {
  accessToken: string;
  user: AuthUser;
  orgId: string | null;
  role: Role | null;
}

const TOKEN_KEY = 'jwt_token';
const USER_KEY = 'jwt_user';
const ORG_KEY = 'jwt_org';
const ROLE_KEY = 'jwt_role';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly apiUrl = 'http://localhost:3000/api/auth';

  private _user = signal<AuthUser | null>(this.loadUser());
  private _orgId = signal<string | null>(this.loadOrgId());
  private _role = signal<Role | null>(this.loadRole());

  readonly user = this._user.asReadonly();
  readonly orgId = this._orgId.asReadonly();
  readonly role = this._role.asReadonly();

  readonly isLoggedIn = computed(() => !!this._user() && !!this.getToken());

  constructor(
    private readonly http: HttpClient,
    private readonly router: Router,
  ) {}

  /** register -> returns verification token (DEV demo), does NOT log user in */
  register(email: string, password: string) {
    return this.http.post<RegisterResponse>(`${this.apiUrl}/register`, {
      email,
      password,
    });
  }

  /** verify -> enables login */
  verify(token: string) {
    return this.http.post<VerifyResponse>(`${this.apiUrl}/verify`, { token });
  }

  /** login -> stores JWT + user */
  login(email: string, password: string) {
    return this.http
      .post<LoginResponse>(`${this.apiUrl}/login`, { email, password })
      .pipe(tap((res) => this.storeAuth(res)));
  }

  logout() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    localStorage.removeItem(ORG_KEY);
    localStorage.removeItem(ROLE_KEY);
    this._user.set(null);
    this._orgId.set(null);
    this._role.set(null);
    this.router.navigate(['/login']);
  }

  getToken(): string | null {
    return localStorage.getItem(TOKEN_KEY);
  }

  private storeAuth(res: LoginResponse) {
    localStorage.setItem(TOKEN_KEY, res.accessToken);
    localStorage.setItem(USER_KEY, JSON.stringify(res.user));

    if (res.orgId) localStorage.setItem(ORG_KEY, res.orgId);
    else localStorage.removeItem(ORG_KEY);

    if (res.role) localStorage.setItem(ROLE_KEY, res.role);
    else localStorage.removeItem(ROLE_KEY);

    this._user.set(res.user);
    this._orgId.set(res.orgId ?? null);
    this._role.set(res.role ?? null);
  }

  private loadUser(): AuthUser | null {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  }

  private loadOrgId(): string | null {
    return localStorage.getItem(ORG_KEY);
  }

  private loadRole(): Role | null {
    const v = localStorage.getItem(ROLE_KEY) as Role | null;
    return v ? v : null;
  }
}