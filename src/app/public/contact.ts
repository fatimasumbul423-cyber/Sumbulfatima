import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Api, ApiError } from '../core/api';
import { ContactResult } from '../core/models';
import { isEmail, openGmail } from '../core/text';
import { BigText } from './big-text.component';
import { RevealDirective } from './reveal.directive';
import { SiteService } from './site.service';

type Field = 'name' | 'email' | 'message';

@Component({
  selector: 'section[app-contact]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BigText, RevealDirective, FormsModule],
  host: { class: 'lt contact', id: 'contact' },
  template: `
    <div class="wrap">
      <h2 class="rv"><small>05</small>Contact</h2>
      <p app-big class="rv" style="--d:.1s" [text]="site.setting('contact_big')"></p>
      <div class="c-grid">
        <div class="c-info">
          <p class="rv" style="--d:.15s">{{ site.setting('contact_text') }}</p>
          <dl class="reach rv" style="--d:.2s">
            @for (l of site.links(); track $index) {
              <dt>{{ l.label }}</dt>
              <dd><a [href]="l.href" [attr.target]="l.external ? '_blank' : null" [attr.rel]="l.external ? 'noopener' : null" (click)="gmail($event, l)">{{ l.text }}</a></dd>
            }
          </dl>
          <p class="reach-note rv" style="--d:.25s">{{ note() }}</p>
        </div>
        <form class="cform rv" style="--d:.3s" id="cf" (ngSubmit)="submit()" novalidate>
          <h3>Send a message</h3>
          <div class="hp" aria-hidden="true"><label>Leave this field empty<input type="text" name="hp_site" tabindex="-1" autocomplete="off" [(ngModel)]="model.hp"></label></div>
          <div class="f"><input id="fn" name="name" autocomplete="name" placeholder=" " maxlength="100" aria-describedby="err0" [attr.aria-invalid]="invalid('name')" [(ngModel)]="model.name" (input)="clear('name')"><label for="fn">Full name</label><span class="err" id="err0">{{ errors()['name'] }}</span></div>
          <div class="f"><input id="fe" name="email" type="email" autocomplete="email" placeholder=" " maxlength="190" aria-describedby="err1" [attr.aria-invalid]="invalid('email')" [(ngModel)]="model.email" (input)="clear('email')"><label for="fe">Email address</label><span class="err" id="err1">{{ errors()['email'] }}</span></div>
          <div class="f"><textarea id="fm" name="message" rows="4" placeholder=" " maxlength="3000" aria-describedby="err2" [attr.aria-invalid]="invalid('message')" [(ngModel)]="model.message" (input)="clear('message')"></textarea><label for="fm">Tell me about your project</label><span class="err" id="err2">{{ errors()['message'] }}</span></div>
          <button class="btn" type="submit" [disabled]="busy()">Send message</button>
          <div class="note" id="note" role="status" aria-live="polite">{{ status() }}</div>
        </form>
      </div>
    </div>`,
})
export class Contact {
  protected readonly site = inject(SiteService);
  private readonly api = inject(Api);

  protected readonly note = computed(() => this.site.setting('contact_note') || 'Replies usually within a day.');
  protected readonly gmail = openGmail;

  protected model = { name: '', email: '', message: '', hp: '' };
  protected readonly errors = signal<Partial<Record<Field, string>>>({});
  protected readonly status = signal('');
  protected readonly busy = signal(false);

  protected invalid(f: Field): string | null {
    const e = this.errors()[f];
    return e ? 'true' : null;
  }

  protected clear(f: Field): void {
    if (this.errors()[f]) this.errors.update((e) => ({ ...e, [f]: '' }));
  }

  /** Same checks and messages as the PHP page's script. */
  private validate(): Partial<Record<Field, string>> {
    const m = this.model;
    const e: Partial<Record<Field, string>> = {};
    if (m.name.trim().length <= 1) e['name'] = 'Please enter your name.';
    if (!isEmail(m.email.trim())) e['email'] = 'Please enter a valid email address.';
    if (m.message.trim().length < 10) e['message'] = 'Please write a short message (at least 10 characters).';
    return e;
  }

  protected async submit(): Promise<void> {
    const errs = this.validate();
    this.errors.set(errs);
    const first = (['name', 'email', 'message'] as Field[]).find((f) => errs[f]);
    if (first) {
      document.getElementById({ name: 'fn', email: 'fe', message: 'fm' }[first])?.focus();
      return;
    }
    this.busy.set(true);
    this.status.set('Sending…');
    try {
      const r = await this.api.post<ContactResult>('/contact', {
        name: this.model.name.trim(),
        email: this.model.email.trim(),
        message: this.model.message.trim(),
        hpSite: this.model.hp,
      });
      this.status.set(r.message || 'Thank you. Your message has been received.');
      this.model = { name: '', email: '', message: '', hp: '' };
      this.errors.set({});
    } catch (e) {
      if (e instanceof ApiError) {
        const shown: Partial<Record<Field, string>> = {};
        for (const f of ['name', 'email', 'message'] as Field[]) if (e.errors[f]) shown[f] = e.errors[f];
        const any = Object.keys(shown).length > 0;
        this.errors.set(shown);
        this.status.set(any ? '' : e.status === 0 ? 'Network error. Please check your connection and try again.' : e.message || 'Something went wrong. Please try again.');
      } else {
        this.status.set('Something went wrong. Please try again.');
      }
    } finally {
      this.busy.set(false);
    }
  }
}
