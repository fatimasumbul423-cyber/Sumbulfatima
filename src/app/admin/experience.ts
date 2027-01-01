import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Api } from '../core/api';
import { Experience, ExperiencePoint } from '../core/models';
import { ToastService } from '../core/toast';

@Component({
  selector: 'app-admin-experience',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule],
  template: `
    @for (x of items(); track x.id) {
      <section class="panel entry">
        <div class="entry-head"><b>{{ x.title }}</b></div>
        <form (ngSubmit)="save(x)">
          <div class="grid" style="grid-template-columns:minmax(0,1fr) minmax(0,1fr) 110px">
            <div class="field"><label [for]="'xt' + x.id">Title</label><input [id]="'xt' + x.id" name="title" type="text" [(ngModel)]="x.title" maxlength="160" required></div>
            <div class="field"><label [for]="'xp' + x.id">Period</label><input [id]="'xp' + x.id" name="period" type="text" [(ngModel)]="x.period" maxlength="120" required></div>
            <div class="field"><label [for]="'xo' + x.id">Order</label><input [id]="'xo' + x.id" name="sortOrder" type="number" [(ngModel)]="x.sortOrder"></div>
          </div>
          <div class="row-actions"><button class="btn sm" type="submit">Save</button><button class="btn danger sm" type="button" (click)="remove(x)">Delete</button></div>
        </form>
        <h3 style="margin:16px 0 8px">Bullet points</h3>
        @for (p of x.points; track p.id) {
          <form class="link-form" (ngSubmit)="savePoint(p)">
            <div class="field" style="flex:1"><label>Point</label><input name="point" type="text" [(ngModel)]="p.point" maxlength="255" required></div>
            <div class="field"><label>Order</label><input name="sortOrder" type="number" [(ngModel)]="p.sortOrder"></div>
            <div class="row-actions" style="margin:0"><button class="btn sm" type="submit">Save</button><button class="btn danger sm" type="button" (click)="removePoint(p)">Delete</button></div>
          </form>
        }
        <form class="link-form add" (ngSubmit)="addPoint(x)">
          <div class="field" style="flex:1"><label>New point</label><input name="point" type="text" [(ngModel)]="newPoint[x.id]" maxlength="255"></div>
          <div class="row-actions" style="margin:0"><button class="btn sm" type="submit">Add point</button></div>
        </form>
      </section>
    }
    <section class="panel">
      <h2>Add an entry</h2>
      <form (ngSubmit)="add()">
        <div class="grid" style="grid-template-columns:minmax(0,1fr) minmax(0,1fr) 110px">
          <div class="field"><label for="nxt">Title</label><input id="nxt" name="title" type="text" [(ngModel)]="draft.title" maxlength="160" required></div>
          <div class="field"><label for="nxp">Period</label><input id="nxp" name="period" type="text" [(ngModel)]="draft.period" maxlength="120" required></div>
          <div class="field"><label for="nxo">Order</label><input id="nxo" name="sortOrder" type="number" [(ngModel)]="draft.sortOrder"></div>
        </div>
        <div class="row-actions"><button class="btn" type="submit">Add entry</button></div>
      </form>
    </section>`,
})
export class AdminExperience implements OnInit {
  private readonly api = inject(Api);
  private readonly toast = inject(ToastService);
  protected readonly items = signal<Experience[]>([]);
  protected newPoint: Record<number, string> = {};
  protected draft = { title: '', period: '', sortOrder: 1 };

  async ngOnInit(): Promise<void> { await this.load(); }

  private async load(): Promise<void> {
    try {
      const l = await this.api.get<Experience[]>('/admin/experiences');
      this.items.set(l);
      this.draft = { title: '', period: '', sortOrder: l.length ? Math.max(...l.map((x) => x.sortOrder)) + 1 : 1 };
    } catch (e) { this.toast.fail(e); }
  }
  private async run(fn: () => Promise<unknown>, ok: string): Promise<void> {
    try { await fn(); this.toast.success(ok); await this.load(); } catch (e) { this.toast.fail(e); }
  }

  protected save(x: Experience): Promise<void> {
    if (!x.title.trim() || !x.period.trim()) { this.toast.error('An entry needs a title and a period.'); return Promise.resolve(); }
    return this.run(() => this.api.put(`/admin/experiences/${x.id}`, { title: x.title, period: x.period, sortOrder: x.sortOrder }), 'Entry saved.');
  }
  protected add(): Promise<void> {
    if (!this.draft.title.trim() || !this.draft.period.trim()) { this.toast.error('An entry needs a title and a period.'); return Promise.resolve(); }
    return this.run(() => this.api.post('/admin/experiences', this.draft), 'Entry added.');
  }
  protected remove(x: Experience): Promise<void> {
    if (!confirm(`Delete “${x.title}” and its points?`)) return Promise.resolve();
    return this.run(() => this.api.delete(`/admin/experiences/${x.id}`), 'Entry deleted.');
  }
  protected savePoint(p: ExperiencePoint): Promise<void> {
    if (!p.point.trim()) { this.toast.error('Write the point first.'); return Promise.resolve(); }
    return this.run(() => this.api.put(`/admin/points/${p.id}`, { point: p.point, sortOrder: p.sortOrder }), 'Point saved.');
  }
  protected addPoint(x: Experience): Promise<void> {
    const point = (this.newPoint[x.id] ?? '').trim();
    if (!point) { this.toast.error('Write the point first.'); return Promise.resolve(); }
    this.newPoint[x.id] = '';
    return this.run(() => this.api.post(`/admin/experiences/${x.id}/points`, { point, sortOrder: x.points.length ? Math.max(...x.points.map((p) => p.sortOrder)) + 1 : 1 }), 'Point added.');
  }
  protected removePoint(p: ExperiencePoint): Promise<void> {
    return this.run(() => this.api.delete(`/admin/points/${p.id}`), 'Point deleted.');
  }
}
