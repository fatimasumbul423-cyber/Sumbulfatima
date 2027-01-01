import { Injectable, inject, signal } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Api } from './api';
import { AdminUser } from './models';

/** Login state of the admin panel plus the small things the layout shows (unread badge, brand). */
@Injectable({ providedIn: 'root' })
export class AdminService {
  private readonly api = inject(Api);
  readonly user = signal<AdminUser | null>(null);
  readonly unread = signal(0);
  readonly brand = signal('sumbul.');

  /** True when the cookie is a valid admin session (GET /api/admin/me). */
  async check(): Promise<boolean> {
    try {
      this.user.set(await this.api.get<AdminUser>('/admin/me'));
      return true;
    } catch {
      this.user.set(null);
      return false;
    }
  }

  async login(username: string, password: string): Promise<void> {
    this.user.set(await this.api.post<AdminUser>('/admin/login', { username, password }));
  }

  async logout(): Promise<void> {
    try {
      await this.api.post('/admin/logout');
    } finally {
      this.user.set(null);
    }
  }

  async refreshUnread(): Promise<void> {
    try {
      this.unread.set((await this.api.get<{ count: number }>('/admin/messages/unread-count')).count);
    } catch {
      /* the badge is optional */
    }
  }

  async refreshBrand(): Promise<void> {
    try {
      const s = await this.api.get<{ settings: Record<string, string> }>('/admin/settings');
      this.brand.set(s.settings['brand'] || 'sumbul.');
    } catch {
      /* keep the default */
    }
  }
}

export const authGuard: CanActivateFn = async () => {
  const admin = inject(AdminService);
  const router = inject(Router); // inject before the first await
  return (await admin.check()) ? true : router.createUrlTree(['/admin/login']);
};
