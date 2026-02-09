import { TestBed } from '@angular/core/testing';
import { ThemeService } from './theme.service';

describe('ThemeService', () => {
  let service: ThemeService;

  beforeEach(() => {
    localStorage.clear();
    document.documentElement.classList.remove('dark');

    // Mock window.matchMedia (not available in JSDOM)
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: jest.fn().mockImplementation((query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: jest.fn(),
        removeListener: jest.fn(),
        addEventListener: jest.fn(),
        removeEventListener: jest.fn(),
        dispatchEvent: jest.fn(),
      })),
    });
  });

  afterEach(() => {
    localStorage.clear();
    document.documentElement.classList.remove('dark');
  });

  describe('initialization', () => {
    it('should default to light mode when no stored preference and OS prefers light', () => {
      // matchMedia defaults to not matching in JSDOM
      TestBed.configureTestingModule({});
      service = TestBed.inject(ThemeService);

      expect(service.isDark()).toBe(false);
      expect(document.documentElement.classList.contains('dark')).toBe(false);
    });

    it('should restore dark mode from localStorage', () => {
      localStorage.setItem('app_theme', 'dark');

      TestBed.configureTestingModule({});
      service = TestBed.inject(ThemeService);

      expect(service.isDark()).toBe(true);
      expect(document.documentElement.classList.contains('dark')).toBe(true);
    });

    it('should restore light mode from localStorage', () => {
      localStorage.setItem('app_theme', 'light');

      TestBed.configureTestingModule({});
      service = TestBed.inject(ThemeService);

      expect(service.isDark()).toBe(false);
      expect(document.documentElement.classList.contains('dark')).toBe(false);
    });
  });

  describe('toggle', () => {
    it('should toggle from light to dark', () => {
      TestBed.configureTestingModule({});
      service = TestBed.inject(ThemeService);

      expect(service.isDark()).toBe(false);

      service.toggle();

      expect(service.isDark()).toBe(true);
      expect(document.documentElement.classList.contains('dark')).toBe(true);
      expect(localStorage.getItem('app_theme')).toBe('dark');
    });

    it('should toggle from dark to light', () => {
      localStorage.setItem('app_theme', 'dark');
      TestBed.configureTestingModule({});
      service = TestBed.inject(ThemeService);

      expect(service.isDark()).toBe(true);

      service.toggle();

      expect(service.isDark()).toBe(false);
      expect(document.documentElement.classList.contains('dark')).toBe(false);
      expect(localStorage.getItem('app_theme')).toBe('light');
    });

    it('should persist preference to localStorage on each toggle', () => {
      TestBed.configureTestingModule({});
      service = TestBed.inject(ThemeService);

      service.toggle(); // -> dark
      expect(localStorage.getItem('app_theme')).toBe('dark');

      service.toggle(); // -> light
      expect(localStorage.getItem('app_theme')).toBe('light');

      service.toggle(); // -> dark
      expect(localStorage.getItem('app_theme')).toBe('dark');
    });
  });
});
