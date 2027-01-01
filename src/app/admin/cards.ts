import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Api } from '../core/api';
import { Card, CardSection } from '../core/models';
import { ToastService } from '../core/toast';

/** The three-card rows of About, Projects and Experience (port of admin/cards.php). */
@Component({
  selector: 'app-admin-cards',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule],
  template: `
    @for (s of sections; track s.key) {
      <section class="panel">
        <h2>{{ s.title }}</h2>
        <p class="sub">{{ s.help }}</p>
        @for (c of cards()[s.key]; track c.id) {
          <form class="entry" (ngSubmit)="save(c)">
            <div class="grid" style="grid-template-columns:minmax(0,1fr) 110px">
              <div class="field"><label [for]="'ct' + c.id">Title</label><input [id]="'ct' + c.id" name="title" type="text" [(ngModel)]="c.title" maxlength="120" required></div>
              <div class="field"><label [for]="'co' + c.id">Order</label><input [id]="'co' + c.id" name="sortOrder" type="number" [(ngModel)]="c.sortOrder"></div>
            </div>
            <div class="field"><label [for]="'cb' + c.id">Text</label><textarea [id]="'cb' + c.id" name="body" rows="3" [(ngModel)]="c.body" required></textarea></div>
            <div class="row-actions"><button class="btn sm" type="submit">Save</button><button class="btn danger sm" type="button" (click)="remove(c)">Delete</button></div>
          </form>
        }
        <h3 style="margin:18px 0 8px">Add a card</h3>
        <form (ngSubmit)="add(s.key)">
          <div class="grid" style="grid-template-columns:minmax(0,1fr) 110px">
            <div class="field"><label>Title</label><input name="title" type="text" [(ngModel)]="drafts[s.key].title" maxlength="120" required></div>
            <div class="field"><label>Order</label><input name="sortOrder" type="number" [(ngModel)]="drafts[s.key].sortOrder"></div>
          </div>
          <div class="field"><label>Text</label><textarea name="body" rows="3" [(ngModel)]="drafts[s.key].body" required></textarea></div>
          <div class="row-actions"><button class="btn" type="submit">Add card</button></div>
        </form>
      </section>
    }`,
})
export class AdminCards implements OnInit {
  private readonly api = inject(Api);
  private readonly toast = inject(ToastService);
  protected readonly sections: { key: CardSection; title: string; help: string }[] = [
    { key: 'about', title: 'About cards', help: 'Three cards under the About text.' },
    { key: 'projects', title: 'Projects cards', help: 'The process cards under the project list.' },
    { key: 'experience', title: 'Experience cards', help: 'The "what I bring to a team" cards.' },
  ];
  protected readonly cards = signal<Record<CardSection, Card[]>>({ about: [], projects: [], experience: [] });
  protected drafts: Record<CardSection, { title: string; body: string; sortOrder: number }> = {
    about: { title: '', body: '', sortOrder: 1 }, projects: { title: '', body: '', sortOrder: 1 }, experience: { title: '', body: '', sortOrder: 1 },
  };

  async ngOnInit(): Promise<void> { await this.load(); }

  private async load(): Promise<void> {
    try {
      const out = { about: [], projects: [], experience: [] } as Record<CardSection, Card[]>;
      for (const s of this.sections) {
        out[s.key] = await this.api.get<Card[]>('/admin/cards', { section: s.key });
        this.drafts[s.key] = { title: '', body: '', sortOrder: out[s.key].length ? Math.max(...out[s.key].map((c) => c.sortOrder)) + 1 : 1 };
      }
      this.cards.set(out);
    } catch (e) { this.toast.fail(e); }
  }

  protected async save(c: Card): Promise<void> {
    if (!c.title.trim() || !c.body.trim()) { this.toast.error('A card needs a title and a text.'); return; }
    try { await this.api.put(`/admin/cards/${c.id}`, { title: c.title, body: c.body, sortOrder: c.sortOrder }); this.toast.success('Card saved.'); } catch (e) { this.toast.fail(e); }
  }
  protected async add(section: CardSection): Promise<void> {
    const d = this.drafts[section];
    if (!d.title.trim() || !d.body.trim()) { this.toast.error('A card needs a title and a text.'); return; }
    try { await this.api.post('/admin/cards', { section, ...d }); this.toast.success('Card added.'); await this.load(); } catch (e) { this.toast.fail(e); }
  }
  protected async remove(c: Card): Promise<void> {
    if (!confirm(`Delete the card “${c.title}”?`)) return;
    try { await this.api.delete(`/admin/cards/${c.id}`); this.toast.success('Card deleted.'); await this.load(); } catch (e) { this.toast.fail(e); }
  }
}
