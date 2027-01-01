import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { SiteService } from './site.service';

export const NAV_ITEMS: { id: string; label: string }[] = [
  { id: 'about', label: 'About' },
  { id: 'skills', label: 'Skills' },
  { id: 'projects', label: 'Projects' },
  { id: 'experience', label: 'Experience' },
  { id: 'contact', label: 'Contact' },
];

/** Fixed top navigation (the active link is set by the scroll-spy in effects.ts). */
@Component({
  selector: 'nav[app-nav]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'top', 'aria-label': 'Primary' },
  template: `<a class="logo" href="#top">✦ {{ site.setting('brand') }}</a>
    <span class="clock">◷ Karachi • {{ time() }}</span>
    <ul>@for (n of items; track n.id) {<li><a [href]="'#' + n.id">{{ n.label }}</a></li>}</ul>`,
})
export class Nav {
  protected readonly site = inject(SiteService);
  protected readonly items = NAV_ITEMS;
  protected readonly time = signal(this.now());

  constructor() {
    const update = () => this.paint();
    addEventListener('scroll', update, { passive: true });
    addEventListener('resize', update);
    const c = window.setInterval(update, 500);
    inject(DestroyRef).onDestroy(() => {
      removeEventListener('scroll', update);
      removeEventListener('resize', update);
      clearInterval(c);
    });
    const t = window.setInterval(() => this.time.set(this.now()), 15000);
    inject(DestroyRef).onDestroy(() => clearInterval(t));
  }

  /** Dark text over light sections, white text over dark ones. */
  private paint(): void {
    const nav = document.querySelector('nav.top');
    if (!nav) return;
    let rgb = [7, 3, 26];
    for (const el of document.elementsFromPoint(innerWidth / 2, nav.clientHeight + 2)) {
      if (nav.contains(el)) continue;
      const [r, g, b, a = 1] = (getComputedStyle(el).backgroundColor.match(/[\d.]+/g) ?? [0, 0, 0, 0]).map(Number);
      if (a < 0.5) continue;
      rgb = [r, g, b];
      break;
    }
    const light = 0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2] > 140;
    (nav as HTMLElement).style.setProperty('--navbg', `rgb(${rgb.join(',')})`);
    nav.classList.toggle('on-light', light);
    nav.classList.toggle('scrolled', scrollY > 30);
  }

  private now(): string {
    return new Date().toLocaleTimeString('en-US', { timeZone: 'Asia/Karachi', hour: 'numeric', minute: '2-digit' });
  }
}
