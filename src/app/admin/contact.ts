import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Api } from '../core/api';
import { AdminService } from '../core/admin';
import { ContactLink, Message } from '../core/models';
import { ToastService } from '../core/toast';

type Tab = 'entries' | 'links' | 'texts';
const PER_PAGE = 20;

/** Contact: form entries, links and texts in three tabs (port of admin/contact.php). */
@Component({
  selector: 'app-admin-contact',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, RouterLink],
  template: `
    <div class="tabs" role="tablist">
      <a routerLink="/admin/contact" [queryParams]="{ tab: 'entries' }" [class.on]="tab() === 'entries'">Messages @if (unread() > 0) {<span class="badge">{{ unread() }}</span>}</a>
      <a routerLink="/admin/contact" [queryParams]="{ tab: 'links' }" [class.on]="tab() === 'links'">Links</a>
      <a routerLink="/admin/contact" [queryParams]="{ tab: 'texts' }" [class.on]="tab() === 'texts'">Texts</a>
    </div>

    @if (tab() === 'entries') {
      <section class="panel">
        <div class="entry-head">
          <div><h2>Messages</h2><p class="sub" style="margin:0">{{ entries().length }} in total, {{ unread() }} new. Everything visitors send through the contact form on your website appears here and in your database.</p></div>
          @if (unread() > 0) {<button class="btn ghost sm" type="button" (click)="readAll()">Mark all as read</button>}
        </div>
        @if (!entries().length) {<p class="empty">No entries yet. When someone fills in the contact form on your site, it shows up here.</p>}
      </section>
      @for (en of pageItems(); track en.id) {
        <section class="panel entry" [id]="'e' + en.id">
          <div class="entry-head"><b>{{ en.name }}</b><span class="pill" [class.off]="en.isRead" [class.on]="!en.isRead">{{ en.isRead ? 'Read' : 'New' }}</span><span class="sub" style="margin:0 0 0 auto">{{ fmt(en.createdAt) }}</span></div>
          <p class="sub" style="margin:4px 0 0">{{ en.email }}</p>
          <p class="msg">{{ en.message }}</p>
          <div class="row-actions">
            <a class="btn sm" [href]="'https://mail.google.com/mail/?view=cm&fs=1&to=' + enc(en.email) + '&su=' + reSubject" target="_blank" rel="noopener">Reply by email</a>
            <button class="btn ghost sm" type="button" (click)="en.isRead = !en.isRead; saveEntry(en)">{{ en.isRead ? 'Mark as new' : 'Mark as read' }}</button>
            <button class="btn danger sm" type="button" (click)="removeEntry(en)">Delete</button>
          </div>
        </section>
      }
      @if (pages() > 1) {
        <div class="tabs">@for (n of pageNumbers(); track n) {<a href="javascript:void 0" [class.on]="n === page()" (click)="page.set(n)">{{ n }}</a>}</div>
      }
    }

    @if (tab() === 'links') {
      <section class="panel">
        <h2>Contact links</h2>
        <p class="sub">These appear in the Contact section and in the footer. Add as many as you like, or hide one without deleting it.</p>
        @if (!links().length) {<p class="empty">No links yet. Add your first one below.</p>}
        @for (l of links(); track l.id) {
          <div class="link-row">
            <form class="link-form" (ngSubmit)="saveLink(l)">
              <div class="field"><label [for]="'ln' + l.id">Name</label><input [id]="'ln' + l.id" name="label" type="text" [(ngModel)]="l.label" maxlength="40" required></div>
              <div class="field"><label [for]="'lv' + l.id">Email or link</label><input [id]="'lv' + l.id" name="value" type="text" [(ngModel)]="l.value" maxlength="255" required></div>
              <div class="field"><label [for]="'lo' + l.id">Order</label><input [id]="'lo' + l.id" name="sortOrder" type="number" [(ngModel)]="l.sortOrder"></div>
              <label class="check"><input type="checkbox" name="isVisible" [(ngModel)]="l.isVisible"> Show</label>
              <div class="row-actions" style="margin:0"><button class="btn sm" type="submit">Save</button><button class="btn danger sm" type="button" (click)="removeLink(l)">Delete</button></div>
            </form>
          </div>
        }
      </section>
      <section class="panel">
        <h2>Add a link</h2>
        <form class="link-form add" (ngSubmit)="addLink()">
          <div class="field"><label for="nn">Name</label><input id="nn" name="label" type="text" [(ngModel)]="draft.label" maxlength="40" placeholder="behance" required></div>
          <div class="field"><label for="nv">Email or link</label><input id="nv" name="value" type="text" [(ngModel)]="draft.value" maxlength="255" placeholder="https://" required></div>
          <div class="field"><label for="no">Order</label><input id="no" name="sortOrder" type="number" [(ngModel)]="draft.sortOrder"></div>
          <label class="check"><input type="checkbox" name="isVisible" [(ngModel)]="draft.isVisible"> Show</label>
          <div class="row-actions" style="margin:0"><button class="btn" type="submit">Add link</button></div>
        </form>
      </section>
    }

    @if (tab() === 'texts') {
      <section class="panel">
        <h2>Texts</h2>
        <p class="sub">The words next to the links and the contact form.</p>
        <form (ngSubmit)="saveTexts()" novalidate>
          @for (f of textFields; track f.key) {
            <div class="field">
              <label [for]="'t_' + f.key">{{ f.label }}</label>
              @if (f.area) {<textarea [id]="'t_' + f.key" [name]="f.key" rows="3" [(ngModel)]="texts[f.key]" [attr.aria-invalid]="textErrors()[f.key] ? 'true' : null"></textarea>}
              @else {<input [id]="'t_' + f.key" [name]="f.key" type="text" [(ngModel)]="texts[f.key]" [attr.aria-invalid]="textErrors()[f.key] ? 'true' : null">}
              @if (f.help) {<span class="help">{{ f.help }}</span>}
              @if (textErrors()[f.key]) {<span class="err">{{ textErrors()[f.key] }}</span>}
            </div>
          }
          <button class="btn" type="submit">Save texts</button>
        </form>
      </section>
    }`,
})
export class AdminContact implements OnInit {
  private readonly api = inject(Api);
  private readonly toast = inject(ToastService);
  private readonly admin = inject(AdminService);
  private readonly route = inject(ActivatedRoute);
  protected readonly router = inject(Router);

  protected readonly tab = signal<Tab>('entries');
  protected readonly entries = signal<Message[]>([]);
  protected readonly links = signal<ContactLink[]>([]);
  protected readonly page = signal(1);
  protected texts: Record<string, string> = { contact_big: '', contact_text: '', contact_note: '' };
  protected readonly textErrors = signal<Record<string, string>>({});
  protected draft = { label: '', value: '', sortOrder: 1, isVisible: true };
  protected readonly reSubject = encodeURIComponent('Re: your message');
  protected readonly textFields = [
    { key: 'contact_big', label: 'Contact statement', area: true, help: 'Use *stars* for the italic accent.' },
    { key: 'contact_text', label: 'Text under the statement', area: true, help: '' },
    { key: 'contact_note', label: 'Small note under the links', area: false, help: 'For example: Replies usually within a day.' },
  ];
  protected readonly enc = encodeURIComponent;
  protected fmt = (s: string): string => new Date(s).toLocaleString();

  protected unread = (): number => this.entries().filter((e) => !e.isRead).length;
  protected pages = (): number => Math.max(1, Math.ceil(this.entries().length / PER_PAGE));
  protected pageNumbers = (): number[] => Array.from({ length: this.pages() }, (_, i) => i + 1);
  protected pageItems = (): Message[] => this.entries().slice((this.page() - 1) * PER_PAGE, this.page() * PER_PAGE);

  ngOnInit(): void {
    this.route.queryParamMap.subscribe((q) => {
      const t = q.get('tab');
      this.tab.set(t === 'links' || t === 'texts' ? t : 'entries');
      void this.load();
    });
  }

  private async load(): Promise<void> {
    try {
      this.entries.set(await this.api.get<Message[]>('/admin/messages'));
      void this.admin.refreshUnread();
      if (this.tab() === 'links') {
        const l = await this.api.get<ContactLink[]>('/admin/contact-links');
        this.links.set(l);
        this.draft = { label: '', value: '', sortOrder: l.length ? Math.max(...l.map((x) => x.sortOrder)) + 1 : 1, isVisible: true };
      }
      if (this.tab() === 'texts') {
        const s = (await this.api.get<{ settings: Record<string, string> }>('/admin/settings')).settings;
        this.texts = { contact_big: s['contact_big'] ?? '', contact_text: s['contact_text'] ?? '', contact_note: s['contact_note'] || 'Replies usually within a day.' };
      }
    } catch (e) { this.toast.fail(e); }
  }

  protected async saveEntry(en: Message): Promise<void> {
    if (!en.name.trim() || !en.email.trim() || !en.message.trim()) { this.toast.error('An entry needs a name, an email and a message.'); return; }
    try { await this.api.put(`/admin/messages/${en.id}`, { name: en.name, email: en.email, message: en.message, isRead: en.isRead }); this.toast.success('Entry saved.'); await this.load(); } catch (e) { this.toast.fail(e); }
  }
  protected async removeEntry(en: Message): Promise<void> {
    if (!confirm(`Delete the entry from “${en.name}”?`)) return;
    try { await this.api.delete(`/admin/messages/${en.id}`); this.toast.success('Entry deleted.'); await this.load(); } catch (e) { this.toast.fail(e); }
  }
  protected async readAll(): Promise<void> {
    try { await this.api.post('/admin/messages/read-all'); this.toast.success('All entries marked as read.'); await this.load(); } catch (e) { this.toast.fail(e); }
  }
  protected async saveLink(l: ContactLink): Promise<void> {
    if (!l.label.trim() || !l.value.trim()) { this.toast.error('A link needs a name and a value.'); return; }
    try { await this.api.put(`/admin/contact-links/${l.id}`, l); this.toast.success('Link saved.'); await this.load(); } catch (e) { this.toast.fail(e); }
  }
  protected async addLink(): Promise<void> {
    if (!this.draft.label.trim() || !this.draft.value.trim()) { this.toast.error('A link needs a name and a value.'); return; }
    try { await this.api.post('/admin/contact-links', this.draft); this.toast.success('Link added.'); await this.load(); } catch (e) { this.toast.fail(e); }
  }
  protected async removeLink(l: ContactLink): Promise<void> {
    if (!confirm(`Delete the link “${l.label}”?`)) return;
    try { await this.api.delete(`/admin/contact-links/${l.id}`); this.toast.success('Link deleted.'); await this.load(); } catch (e) { this.toast.fail(e); }
  }
  protected async saveTexts(): Promise<void> {
    const errs: Record<string, string> = {};
    for (const f of this.textFields) if (!(this.texts[f.key] ?? '').trim()) errs[f.key] = 'This field cannot be empty.';
    this.textErrors.set(errs);
    if (Object.keys(errs).length) { this.toast.error('Some fields need your attention.'); return; }
    try { await this.api.put('/admin/settings', { settings: this.texts }); this.toast.success('Texts saved.'); } catch (e) { this.textErrors.set(this.toast.fail(e)); }
  }
}
