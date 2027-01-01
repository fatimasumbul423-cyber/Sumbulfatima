import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Api } from '../core/api';
import { Marquee, MarqueeWord, Skill, SkillGroup } from '../core/models';
import { ToastService } from '../core/toast';

/** Skill groups with their tags, plus the two scrolling lines (port of admin/skills.php). */
@Component({
  selector: 'app-admin-skills',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule],
  template: `
    @for (g of groups(); track g.id) {
      <section class="panel entry">
        <div class="entry-head"><b>{{ g.title }}</b></div>
        <form (ngSubmit)="saveGroup(g)">
          <div class="grid" style="grid-template-columns:minmax(0,1fr) 110px">
            <div class="field"><label [for]="'gt' + g.id">Group title</label><input [id]="'gt' + g.id" name="title" type="text" [(ngModel)]="g.title" maxlength="120" required></div>
            <div class="field"><label [for]="'go' + g.id">Order</label><input [id]="'go' + g.id" name="sortOrder" type="number" [(ngModel)]="g.sortOrder"></div>
          </div>
          <div class="field"><label [for]="'gd' + g.id">Description</label><textarea [id]="'gd' + g.id" name="description" rows="3" [(ngModel)]="g.description" required></textarea></div>
          <div class="row-actions"><button class="btn sm" type="submit">Save group</button><button class="btn danger sm" type="button" (click)="removeGroup(g)">Delete group</button></div>
        </form>
        <h3 style="margin:16px 0 8px">Skills in this group</h3>
        @for (s of g.skills; track s.id) {
          <form class="link-form" (ngSubmit)="saveSkill(s)">
            <div class="field"><label>Name</label><input name="name" type="text" [(ngModel)]="s.name" maxlength="80" required></div>
            <div class="field"><label>Order</label><input name="sortOrder" type="number" [(ngModel)]="s.sortOrder"></div>
            <div class="row-actions" style="margin:0"><button class="btn sm" type="submit">Save</button><button class="btn danger sm" type="button" (click)="removeSkill(s)">Delete</button></div>
          </form>
        }
        <form class="link-form add" (ngSubmit)="addSkill(g)">
          <div class="field"><label>New skill</label><input name="name" type="text" [(ngModel)]="newSkill[g.id]" maxlength="80" placeholder="e.g. TypeScript"></div>
          <div class="row-actions" style="margin:0"><button class="btn sm" type="submit">Add skill</button></div>
        </form>
      </section>
    }
    <section class="panel">
      <h2>Add a skill group</h2>
      <form (ngSubmit)="addGroup()">
        <div class="grid" style="grid-template-columns:minmax(0,1fr) 110px">
          <div class="field"><label for="ngt">Group title</label><input id="ngt" name="title" type="text" [(ngModel)]="draft.title" maxlength="120" required></div>
          <div class="field"><label for="ngo">Order</label><input id="ngo" name="sortOrder" type="number" [(ngModel)]="draft.sortOrder"></div>
        </div>
        <div class="field"><label for="ngd">Description</label><textarea id="ngd" name="description" rows="3" [(ngModel)]="draft.description" required></textarea></div>
        <div class="row-actions"><button class="btn" type="submit">Add group</button></div>
      </form>
    </section>
    @for (l of lines; track l.no) {
      <section class="panel">
        <h2>{{ l.title }}</h2>
        <p class="sub">{{ l.help }}</p>
        @for (w of marquee()[l.key]; track w.id) {
          <form class="link-form" (ngSubmit)="saveWord(w)">
            <div class="field"><label>Word</label><input name="word" type="text" [(ngModel)]="w.word" maxlength="80" required></div>
            <div class="field"><label>Order</label><input name="sortOrder" type="number" [(ngModel)]="w.sortOrder"></div>
            <div class="row-actions" style="margin:0"><button class="btn sm" type="submit">Save</button><button class="btn danger sm" type="button" (click)="removeWord(w)">Delete</button></div>
          </form>
        }
        <form class="link-form add" (ngSubmit)="addWord(l.no, l.key)">
          <div class="field"><label>New word</label><input name="word" type="text" [(ngModel)]="newWord[l.no]" maxlength="80"></div>
          <div class="row-actions" style="margin:0"><button class="btn sm" type="submit">Add word</button></div>
        </form>
      </section>
    }`,
})
export class AdminSkills implements OnInit {
  private readonly api = inject(Api);
  private readonly toast = inject(ToastService);
  protected readonly groups = signal<SkillGroup[]>([]);
  protected readonly marquee = signal<Marquee>({ line1: [], line2: [] });
  protected newSkill: Record<number, string> = {};
  protected newWord: Record<number, string> = {};
  protected draft = { title: '', description: '', sortOrder: 1 };
  protected readonly lines: { no: 1 | 2; key: 'line1' | 'line2'; title: string; help: string }[] = [
    { no: 1, key: 'line1', title: 'Scrolling line 1 (tools)', help: 'The first moving line of words on your site.' },
    { no: 2, key: 'line2', title: 'Scrolling line 2 (areas)', help: 'The second moving line of words.' },
  ];

  async ngOnInit(): Promise<void> { await this.load(); }

  private async load(): Promise<void> {
    try {
      const g = await this.api.get<SkillGroup[]>('/admin/skill-groups');
      this.groups.set(g);
      this.draft = { title: '', description: '', sortOrder: g.length ? Math.max(...g.map((x) => x.sortOrder)) + 1 : 1 };
      this.marquee.set(await this.api.get<Marquee>('/admin/marquee'));
    } catch (e) { this.toast.fail(e); }
  }

  private async run(fn: () => Promise<unknown>, ok: string): Promise<void> {
    try { await fn(); this.toast.success(ok); await this.load(); } catch (e) { this.toast.fail(e); }
  }

  protected saveGroup(g: SkillGroup): Promise<void> {
    if (!g.title.trim() || !g.description.trim()) { this.toast.error('A group needs a title and a description.'); return Promise.resolve(); }
    return this.run(() => this.api.put(`/admin/skill-groups/${g.id}`, { title: g.title, description: g.description, sortOrder: g.sortOrder }), 'Group saved.');
  }
  protected addGroup(): Promise<void> {
    if (!this.draft.title.trim() || !this.draft.description.trim()) { this.toast.error('A group needs a title and a description.'); return Promise.resolve(); }
    return this.run(() => this.api.post('/admin/skill-groups', this.draft), 'Group added.');
  }
  protected removeGroup(g: SkillGroup): Promise<void> {
    if (!confirm(`Delete the group “${g.title}” and all its skills?`)) return Promise.resolve();
    return this.run(() => this.api.delete(`/admin/skill-groups/${g.id}`), 'Group deleted.');
  }
  protected saveSkill(s: Skill): Promise<void> {
    if (!s.name.trim()) { this.toast.error('A skill needs a name.'); return Promise.resolve(); }
    return this.run(() => this.api.put(`/admin/skills/${s.id}`, { name: s.name, sortOrder: s.sortOrder }), 'Skill saved.');
  }
  protected addSkill(g: SkillGroup): Promise<void> {
    const name = (this.newSkill[g.id] ?? '').trim();
    if (!name) { this.toast.error('A skill needs a name.'); return Promise.resolve(); }
    this.newSkill[g.id] = '';
    return this.run(() => this.api.post(`/admin/skill-groups/${g.id}/skills`, { name, sortOrder: g.skills.length ? Math.max(...g.skills.map((x) => x.sortOrder)) + 1 : 1 }), 'Skill added.');
  }
  protected removeSkill(s: Skill): Promise<void> {
    return this.run(() => this.api.delete(`/admin/skills/${s.id}`), 'Skill deleted.');
  }
  protected saveWord(w: MarqueeWord): Promise<void> {
    if (!w.word.trim()) { this.toast.error('Enter a word.'); return Promise.resolve(); }
    return this.run(() => this.api.put(`/admin/marquee/${w.id}`, { word: w.word, sortOrder: w.sortOrder }), 'Word saved.');
  }
  protected addWord(lineNo: 1 | 2, key: 'line1' | 'line2'): Promise<void> {
    const word = (this.newWord[lineNo] ?? '').trim();
    if (!word) { this.toast.error('Enter a word.'); return Promise.resolve(); }
    this.newWord[lineNo] = '';
    const list = this.marquee()[key];
    return this.run(() => this.api.post('/admin/marquee', { lineNo, word, sortOrder: list.length ? Math.max(...list.map((x) => x.sortOrder)) + 1 : 1 }), 'Word added.');
  }
  protected removeWord(w: MarqueeWord): Promise<void> {
    return this.run(() => this.api.delete(`/admin/marquee/${w.id}`), 'Word deleted.');
  }
}
