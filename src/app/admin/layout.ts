import { ChangeDetectionStrategy, Component, OnDestroy, OnInit, inject } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AdminService } from '../core/admin';
import { ToastService } from '../core/toast';

interface NavItem { path: string; label: string; icon: SafeHtml; exact?: boolean }

/** Sidebar + header + toasts around every admin page (port of admin/includes/layout.php). */
@Component({
  selector: 'app-admin-layout',
  host: { style: 'display:contents' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <aside class="side">
      <a class="brand" routerLink="/admin">{{ admin.brand() }} <small>admin</small></a>
      <nav aria-label="Admin">
        @for (g of groups; track g.label) {
          <p class="grp">{{ g.label }}</p>
          @for (n of g.items; track n.path) {
            <a [routerLink]="'/admin' + n.path" routerLinkActive="on" [routerLinkActiveOptions]="{ exact: !!n.exact }" ariaCurrentWhenActive="page">
              <span class="ico" [innerHTML]="n.icon"></span>{{ n.label }}
              @if (n.path === '/contact' && admin.unread() > 0) {<span class="badge">{{ admin.unread() }}</span>}
            </a>
          }
        }
      </nav>
      <div class="side-foot">
        <a href="/" target="_blank" rel="noopener">View site ↗</a>
        <button type="button" class="link" (click)="logout()">Log out {{ admin.user()?.username }}</button>
      </div>
    </aside>
    <div class="main">
      <header class="top"><h1>{{ title }}</h1><div class="who-chip"><span class="av">{{ (admin.user()?.username || 'A').charAt(0).toUpperCase() }}</span><span>{{ admin.user()?.username }}</span></div></header>
      <div class="toasts" aria-live="polite">
        @for (t of toast.items(); track t.id) {
          <div class="flash" [class.success]="t.type === 'success'" [class.error]="t.type === 'error'" role="status" (click)="toast.dismiss(t.id)">{{ t.text }}</div>
        }
      </div>
      <main class="content"><router-outlet /></main>
    </div>`,
})
export class AdminLayout implements OnInit, OnDestroy {
  protected readonly admin = inject(AdminService);
  protected readonly toast = inject(ToastService);
  private readonly router = inject(Router);
  private readonly san = inject(DomSanitizer);
  private ico(paths: string): SafeHtml {
    return this.san.bypassSecurityTrustHtml(`<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`);
  }

  protected get title(): string {
    const t = document.title.replace(/ · Admin$/, '');
    return t || 'Admin';
  }

  protected readonly groups: { label: string; items: NavItem[] }[] = [
    { label: 'Overview', items: [{ path: '', label: 'Dashboard', exact: true, icon: this.ico('<path d="M3 13h8V3H3zM13 21h8V11h-8zM13 3v6h8V3zM3 21h8v-6H3z"/>') }] },
    {
      label: 'Content',
      items: [
        { path: '/settings', label: 'Texts & links', icon: this.ico('<path d="M4 6h16M4 12h16M4 18h10"/>') },
        { path: '/cards', label: 'Cards', icon: this.ico('<rect x="3" y="4" width="18" height="6" rx="1.5"/><rect x="3" y="14" width="18" height="6" rx="1.5"/>') },
        { path: '/projects', label: 'Projects', icon: this.ico('<path d="M3 7h6l2 2h10v10H3z"/>') },
        { path: '/skills', label: 'Skills', icon: this.ico('<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>') },
        { path: '/experience', label: 'Experience', icon: this.ico('<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V4h6v3"/>') },
        { path: '/contact', label: 'Contact', icon: this.ico('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 7 9-7"/>') },
      ],
    },
    { label: 'Account', items: [{ path: '/password', label: 'Password', icon: this.ico('<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>') }] },
  ];

  ngOnInit(): void {
    document.body.classList.add('admin');
    void this.admin.refreshUnread();
    void this.admin.refreshBrand();
  }
  ngOnDestroy(): void {
    document.body.classList.remove('admin');
  }

  protected async logout(): Promise<void> {
    await this.admin.logout();
    await this.router.navigateByUrl('/admin/login');
  }
}
