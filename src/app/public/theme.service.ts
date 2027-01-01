import { DOCUMENT } from '@angular/common';
import { Injectable, inject, signal } from '@angular/core';

export type ThemeKey = 'mono' | 'peach' | 'olive' | 'sky';

export interface ThemeDef { key: ThemeKey; label: string; color: string; swatches: string[] }

/** The colour themes (includes/theme-terminal.php + main.js). */
export const THEMES: ThemeDef[] = [
  { key: 'mono', label: 'mono', color: '#0A0A0A', swatches: ['#0A0A0A', '#8C8C8C', '#F5F5F5'] },
  { key: 'sky', label: 'lavender-sky', color: '#5B4B85', swatches: ['#FBF9FF', '#E4DDF3', '#C9B9E8', '#5B4B85'] },
  { key: 'olive', label: 'olive-cream', color: '#7C8359', swatches: ['#FFFDF4', '#D5D9B7', '#A8AE83', '#7C8359'] },
  { key: 'peach', label: 'peach-rose', color: '#7A3E52', swatches: ['#F5EEE6', '#FFF8E3', '#F3D7CA', '#E6A4B4'] },
];

const STORAGE_KEY = 'sf-theme';
const ICON_FALLBACK = 'assets/img/favicon.svg';

/** Sets html[data-t], the theme-color meta tag and the favicon colour; remembers the choice in localStorage. */
@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly doc = inject(DOCUMENT);
  readonly current = signal<ThemeKey>('mono');
  /** The theme-color the site settings asked for (used until a theme is chosen). */
  private baseColor = '#0A0A0A';

  /** Applies the saved theme (quietly). */
  restore(): void {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      const t = THEMES.find((x) => x.key === saved);
      if (t) this.set(t.key, true);
    } catch {
      /* storage blocked */
    }
  }

  setBaseColor(c: string): void {
    this.baseColor = c || '#0A0A0A';
    if (this.current() === 'mono') this.meta(this.baseColor);
  }

  set(key: ThemeKey, quiet = false): ThemeDef | null {
    const t = THEMES.find((x) => x.key === key);
    if (!t) return null;
    const root = this.doc.documentElement;
    if (key === 'mono') root.removeAttribute('data-t');
    else root.setAttribute('data-t', key);
    this.current.set(key);
    this.meta(key === 'mono' ? this.baseColor : t.color);
    this.icon(t.color);
    if (!quiet) {
      try {
        localStorage.setItem(STORAGE_KEY, key);
      } catch {
        /* ignore */
      }
    } else if (key !== 'mono') {
      /* nothing to save when restoring */
    }
    return t;
  }

  /** Leaves the public site: drop the theme attribute and restore the plain favicon. */
  reset(): void {
    this.doc.documentElement.removeAttribute('data-t');
    this.doc.querySelector('link[rel="icon"]')?.setAttribute('href', ICON_FALLBACK);
    this.current.set('mono');
  }

  private meta(color: string): void {
    this.doc.querySelector('meta[name="theme-color"]')?.setAttribute('content', color);
  }

  private icon(color: string): void {
    const ic = this.doc.querySelector('link[rel="icon"]');
    if (!ic) return;
    const svg =
      "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'><rect width='64' height='64' rx='16' fill='" +
      color +
      "'/><text x='32' y='44' font-size='36' font-weight='700' text-anchor='middle' fill='#F5F5F5' font-family='sans-serif'>S</text></svg>";
    ic.setAttribute('href', 'data:image/svg+xml,' + encodeURIComponent(svg));
  }
}
