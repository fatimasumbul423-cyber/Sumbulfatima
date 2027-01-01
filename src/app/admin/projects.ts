import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Api } from '../core/api';
import { Project } from '../core/models';
import { ToastService } from '../core/toast';
import { validUrl } from '../core/text';

type Draft = Omit<Project, 'id'> & { id?: number };

@Component({
  selector: 'app-admin-projects',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, NgTemplateOutlet],
  template: `
    @for (p of items(); track p.id) {
      <section class="panel entry">
        <div class="entry-head"><b>{{ p.title }}</b><span class="pill" [class.on]="p.isVisible" [class.off]="!p.isVisible">{{ p.isVisible ? 'Visible' : 'Hidden' }}</span></div>
        <form (ngSubmit)="save(p)" [attr.id]="'f' + p.id">
          <ng-container [ngTemplateOutlet]="fields" [ngTemplateOutletContext]="{ $implicit: p, pre: 'p' + p.id }" />
          <div class="row-actions">
            <button class="btn sm" type="submit">Save</button>
            <button class="btn danger sm" type="button" (click)="remove(p)">Delete</button>
          </div>
        </form>
      </section>
    }
    <section class="panel">
      <h2>Add a project</h2>
      <p class="sub">New projects appear at the end of the list on your site.</p>
      <form (ngSubmit)="add()">
        <ng-container [ngTemplateOutlet]="fields" [ngTemplateOutletContext]="{ $implicit: draft, pre: 'n' }" />
        <div class="row-actions"><button class="btn" type="submit">Add project</button></div>
      </form>
    </section>
    <ng-template #fields let-p let-pre="pre">
      <div class="grid" style="grid-template-columns:minmax(0,1fr) 110px">
        <div class="field"><label [for]="pre + 't'">Title</label><input [id]="pre + 't'" name="title" type="text" [(ngModel)]="p.title" maxlength="120" required></div>
        <div class="field"><label [for]="pre + 'o'">Order</label><input [id]="pre + 'o'" name="sortOrder" type="number" [(ngModel)]="p.sortOrder"></div>
      </div>
      <div class="grid c2">
        <div class="field"><label [for]="pre + 'k'">Technologies</label><input [id]="pre + 'k'" name="tech" type="text" [(ngModel)]="p.tech" maxlength="160" required><span class="help">For example: HTML · CSS · JavaScript</span></div>
        <div class="field"><label [for]="pre + 'm'">Role line (optional)</label><input [id]="pre + 'm'" name="meta" type="text" [(ngModel)]="p.meta" maxlength="160"><span class="help">For example: Design · Development</span></div>
      </div>
      <div class="field"><label [for]="pre + 'd'">Description</label><textarea [id]="pre + 'd'" name="description" rows="3" maxlength="1000" [(ngModel)]="p.description" required></textarea></div>
      <div class="field"><label [for]="pre + 'u'">Project link (optional)</label><input [id]="pre + 'u'" name="url" type="url" [(ngModel)]="p.url" maxlength="255" placeholder="https://"><span class="help">When set, hovering the project on your site shows a screenshot of this page.</span></div>
      <label class="check"><input type="checkbox" name="isVisible" [(ngModel)]="p.isVisible"> Show on the site</label>
    </ng-template>`,
})
export class AdminProjects implements OnInit {
  private readonly api = inject(Api);
  private readonly toast = inject(ToastService);
  protected readonly items = signal<Project[]>([]);
  protected draft: Draft = this.blank(1);

  private blank(order: number): Draft {
    return { title: '', tech: '', description: '', meta: '', url: '', isVisible: true, sortOrder: order };
  }

  async ngOnInit(): Promise<void> { await this.load(); }

  private async load(): Promise<void> {
    try {
      const l = await this.api.get<Project[]>('/admin/projects');
      this.items.set(l);
      this.draft = this.blank(l.length ? Math.max(...l.map((x) => x.sortOrder)) + 1 : 1);
    } catch (e) { this.toast.fail(e); }
  }

  private check(p: Draft): boolean {
    if (!p.title.trim() || !p.tech.trim() || !p.description.trim()) { this.toast.error('A project needs a title, the technologies and a description.'); return false; }
    if (p.url && !validUrl(p.url)) { this.toast.error('The project link must start with http:// or https://'); return false; }
    return true;
  }

  protected async save(p: Project): Promise<void> {
    if (!this.check(p)) return;
    try { await this.api.put(`/admin/projects/${p.id}`, p); this.toast.success('Project saved.'); await this.load(); } catch (e) { this.toast.fail(e); }
  }
  protected async add(): Promise<void> {
    if (!this.check(this.draft)) return;
    try { await this.api.post('/admin/projects', this.draft); this.toast.success('Project added.'); await this.load(); } catch (e) { this.toast.fail(e); }
  }
  protected async remove(p: Project): Promise<void> {
    if (!confirm(`Delete the project “${p.title}”?`)) return;
    try { await this.api.delete(`/admin/projects/${p.id}`); this.toast.success('Project deleted.'); await this.load(); } catch (e) { this.toast.fail(e); }
  }
}
