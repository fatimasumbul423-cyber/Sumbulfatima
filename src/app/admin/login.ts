import { ChangeDetectionStrategy, Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AdminService } from '../core/admin';
import { ApiError } from '../core/api';

@Component({
  selector: 'app-admin-login',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule],
  template: `
    <form class="login-card" (ngSubmit)="submit()" novalidate>
      <h1>Admin</h1>
      <p class="sub">Sign in to manage your portfolio.</p>
      @if (error()) {<div class="flash error" role="alert">{{ error() }}</div>}
      <div class="field"><label for="u">Username</label><input id="u" name="username" type="text" autocomplete="username" [(ngModel)]="username" required autofocus></div>
      <div class="field"><label for="p">Password</label><input id="p" name="password" type="password" autocomplete="current-password" [(ngModel)]="password" required></div>
      <button class="btn" type="submit" [disabled]="busy()">{{ busy() ? 'Signing in…' : 'Sign in' }}</button>
    </form>`,
})
export class AdminLogin implements OnInit, OnDestroy {
  private readonly admin = inject(AdminService);
  private readonly router = inject(Router);
  protected username = '';
  protected password = '';
  protected readonly error = signal('');
  protected readonly busy = signal(false);

  ngOnInit(): void {
    document.body.classList.add('login');
    void this.admin.check().then((ok) => { if (ok) void this.router.navigateByUrl('/admin'); });
  }
  ngOnDestroy(): void {
    document.body.classList.remove('login');
  }

  protected async submit(): Promise<void> {
    if (!this.username.trim() || !this.password) { this.error.set('Enter your username and password.'); return; }
    this.busy.set(true);
    this.error.set('');
    try {
      await this.admin.login(this.username.trim(), this.password);
      await this.router.navigateByUrl('/admin');
    } catch (e) {
      this.error.set(e instanceof ApiError ? e.message : 'Sign in failed.');
    } finally {
      this.busy.set(false);
    }
  }
}
