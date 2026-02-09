import { TestBed } from '@angular/core/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideHttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { AuthService, LoginResponse } from './auth.service';

describe('AuthService', () => {
  let service: AuthService;
  let httpMock: HttpTestingController;
  let routerSpy: jest.Mocked<Router>;

  beforeEach(() => {
    localStorage.clear();
    routerSpy = { navigate: jest.fn() } as any;

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: Router, useValue: routerSpy },
      ],
    });

    service = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  describe('initial state', () => {
    it('should start as logged out when no stored data', () => {
      expect(service.user()).toBeNull();
      expect(service.orgId()).toBeNull();
      expect(service.role()).toBeNull();
      expect(service.isLoggedIn()).toBe(false);
    });

    it('should restore user from localStorage', () => {
      localStorage.setItem('jwt_token', 'some-token');
      localStorage.setItem('jwt_user', JSON.stringify({ id: 'u1', email: 'a@b.com' }));
      localStorage.setItem('jwt_org', 'org-1');
      localStorage.setItem('jwt_role', 'Owner');

      // Recreate service to pick up stored values
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({
        providers: [
          provideHttpClient(),
          provideHttpClientTesting(),
          { provide: Router, useValue: routerSpy },
        ],
      });

      const freshService = TestBed.inject(AuthService);
      expect(freshService.user()?.email).toBe('a@b.com');
      expect(freshService.orgId()).toBe('org-1');
      expect(freshService.role()).toBe('Owner');
      expect(freshService.isLoggedIn()).toBe(true);
    });
  });

  describe('register', () => {
    it('should POST to /api/auth/register', () => {
      service.register('test@test.com', 'password123').subscribe();

      const req = httpMock.expectOne('http://localhost:3000/api/auth/register');
      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual({ email: 'test@test.com', password: 'password123' });
      req.flush({ message: 'ok', verificationToken: 'tok-123' });
    });
  });

  describe('verify', () => {
    it('should POST to /api/auth/verify', () => {
      service.verify('token-abc').subscribe();

      const req = httpMock.expectOne('http://localhost:3000/api/auth/verify');
      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual({ token: 'token-abc' });
      req.flush({ message: 'verified' });
    });
  });

  describe('login', () => {
    const loginResponse: LoginResponse = {
      accessToken: 'jwt-xyz',
      user: { id: 'u1', email: 'test@test.com' },
      orgId: 'org-1',
      role: 'Admin',
    };

    it('should POST to /api/auth/login and store auth data', () => {
      service.login('test@test.com', 'pass123').subscribe((res) => {
        expect(res.accessToken).toBe('jwt-xyz');
      });

      const req = httpMock.expectOne('http://localhost:3000/api/auth/login');
      expect(req.request.method).toBe('POST');
      req.flush(loginResponse);

      expect(localStorage.getItem('jwt_token')).toBe('jwt-xyz');
      expect(service.user()?.email).toBe('test@test.com');
      expect(service.orgId()).toBe('org-1');
      expect(service.role()).toBe('Admin');
      expect(service.isLoggedIn()).toBe(true);
    });

    it('should handle null orgId and role', () => {
      const noOrgResponse: LoginResponse = {
        accessToken: 'jwt-abc',
        user: { id: 'u2', email: 'solo@test.com' },
        orgId: null,
        role: null,
      };

      service.login('solo@test.com', 'pass123').subscribe();

      const req = httpMock.expectOne('http://localhost:3000/api/auth/login');
      req.flush(noOrgResponse);

      expect(service.orgId()).toBeNull();
      expect(service.role()).toBeNull();
    });
  });

  describe('logout', () => {
    it('should clear all stored data and navigate to /login', () => {
      // Simulate a logged-in state
      localStorage.setItem('jwt_token', 'tok');
      localStorage.setItem('jwt_user', '{}');
      localStorage.setItem('jwt_org', 'org');
      localStorage.setItem('jwt_role', 'Owner');

      service.logout();

      expect(localStorage.getItem('jwt_token')).toBeNull();
      expect(localStorage.getItem('jwt_user')).toBeNull();
      expect(localStorage.getItem('jwt_org')).toBeNull();
      expect(localStorage.getItem('jwt_role')).toBeNull();
      expect(service.user()).toBeNull();
      expect(service.orgId()).toBeNull();
      expect(service.role()).toBeNull();
      expect(routerSpy.navigate).toHaveBeenCalledWith(['/login']);
    });
  });

  describe('getToken', () => {
    it('should return the stored JWT token', () => {
      localStorage.setItem('jwt_token', 'my-token');
      expect(service.getToken()).toBe('my-token');
    });

    it('should return null when no token is stored', () => {
      expect(service.getToken()).toBeNull();
    });
  });
});
