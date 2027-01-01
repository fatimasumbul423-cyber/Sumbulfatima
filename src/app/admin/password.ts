import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Api } from '../core/api';
import { ToastService } from '../core/toast';

@Component({
  selector: 'app-admin-password',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule],
  template: `
    <section class="panel" style="max-width:560px">
      <h2>Change password</h2>
      <p class="sub">Choose a strong password before your site goes online.</p>
      <form (ngSubmit)="save()" novalidate>
        @for (f of fields; track f.key) {
          <div class="field">
            <label [for]="'pw_' + f.key">{{ f.label }}</label>
            <input [id]="'pw_' + f.key" [name]="f.key" type="password" [autocomplete]="f.key === 'current' ? 'current-password' : 'new-password'" [(ngModel)]="model[f.key]" [attr.aria-invalid]="errors()[f.key] ? 'true' : null">
            @if (f.help) {<span class="help">{{ f.help }}</span>}
            @if (errors()[f.key]) {<span class="err">{{ errors()[f.key] }}</span>}
          </div>
        }
        <button class="btn" type="submit">Save</button>
      </form>
    </section>`,
})
export class AdminPassword {
  private readonly api = inject(Api);
  private readonly toast = inject(ToastService);
  protected readonly errors = signal<Record<string, string>>({});
  protected model: Record<string, string> = { current: '', new: '', confirm: '' };
  protected readonly fields = [
    { key: 'current', label: 'Current password', help: '' },
    { key: 'new', label: 'New password', help: 'At least 8 characters.' },
    { key: 'confirm', label: 'Repeat new password', help: '' },
  ];

  protected async save(): Promise<void> {
    this.errors.set({});
    try {
      await this.api.post('/admin/password', this.model);
      this.model = { current: '', new: '', confirm: '' };
      this.toast.success('Password changed.');
    } catch (e) {
      this.errors.set(this.toast.fail(e));
    }
  }
}
