import { DOCUMENT } from '@angular/common';
import { Injectable, inject } from '@angular/core';

/** Switches between the site stylesheet (style.css) and the admin one (admin.css); index.html loads both. */
@Injectable({ providedIn: 'root' })
export class StyleService {
  private readonly doc = inject(DOCUMENT);

  use(area: 'site' | 'admin'): void {
    this.doc.documentElement.setAttribute('data-area', area);
    const site = this.doc.getElementById('css-site') as HTMLLinkElement | null;
    const admin = this.doc.getElementById('css-admin') as HTMLLinkElement | null;
    if (site) site.media = area === 'site' ? 'all' : 'not all';
    if (admin) admin.media = area === 'admin' ? 'all' : 'not all';
  }

  /** Sets the class of <body> (the admin CSS styles body.admin and body.login). */
  body(cls: string | null): void {
    this.doc.body.classList.remove('admin', 'login');
    if (cls) this.doc.body.classList.add(cls);
  }
}
