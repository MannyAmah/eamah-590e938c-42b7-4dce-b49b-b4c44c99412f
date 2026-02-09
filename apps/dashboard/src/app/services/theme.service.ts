import { Injectable, signal } from '@angular/core';

const THEME_KEY = 'app_theme';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private _dark = signal(this.loadTheme());
  readonly isDark = this._dark.asReadonly();

  constructor() {
    this.applyTheme(this._dark());
  }

  toggle() {
    const next = !this._dark();
    this._dark.set(next);
    this.applyTheme(next);
    localStorage.setItem(THEME_KEY, next ? 'dark' : 'light');
  }

  private applyTheme(dark: boolean) {
    document.documentElement.classList.toggle('dark', dark);
  }

  private loadTheme(): boolean {
    const stored = localStorage.getItem(THEME_KEY);
    if (stored) return stored === 'dark';
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  }
}
