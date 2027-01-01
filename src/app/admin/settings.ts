import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Api } from '../core/api';
import { ToastService } from '../core/toast';

type FType = 'text' | 'textarea' | 'color';
interface Field { key: string; label: string; type: FType; help: string }

/** Texts & links (port of admin/settings.php). */
@Component({
  selector: 'app-admin-settings',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule],
  template: `
    <form (ngSubmit)="save()" novalidate>
      @for (g of groups; track g.name) {
        <section class="panel" style="margin-bottom:22px">
          <h2>{{ g.name }}</h2>
          @for (f of g.fields; track f.key) {
            <div class="field">
              <label [for]="'s_' + f.key">{{ f.label }}</label>
              @if (f.type === 'textarea') {
                <textarea [id]="'s_' + f.key" [name]="f.key" rows="3" [(ngModel)]="values[f.key]" [attr.aria-invalid]="errors()[f.key] ? 'true' : null"></textarea>
              } @else {
                <input [id]="'s_' + f.key" [name]="f.key" [type]="f.type" [(ngModel)]="values[f.key]" [attr.aria-invalid]="errors()[f.key] ? 'true' : null">
              }
              @if (f.help) {<span class="help">{{ f.help }}</span>}
              @if (errors()[f.key]) {<span class="err">{{ errors()[f.key] }}</span>}
            </div>
          }
        </section>
      }
      <div class="row-actions"><button class="btn" type="submit">Save changes</button><a class="btn ghost" href="/" target="_blank" rel="noopener">View site ↗</a></div>
    </form>`,
})
export class AdminSettings implements OnInit {
  private readonly api = inject(Api);
  private readonly toast = inject(ToastService);
  protected values: Record<string, string> = {};
  protected readonly errors = signal<Record<string, string>>({});

  protected readonly groups: { name: string; fields: Field[] }[] = [
    { name: 'Site & search engines', fields: [
      { key: 'site_name', label: 'Your name', type: 'text', help: 'Used in the footer and the copyright line.' },
      { key: 'site_title', label: 'Browser tab title', type: 'text', help: '' },
      { key: 'brand', label: 'Logo text (top left)', type: 'text', help: '' },
      { key: 'meta_description', label: 'Search engine description', type: 'textarea', help: 'One or two sentences about you. Shown in Google results.' },
      { key: 'theme_color', label: 'Browser bar colour', type: 'color', help: 'Colour of the address bar on phones.' },
    ] },
    { name: 'Hero (first screen)', fields: [
      { key: 'hero_eyebrow', label: 'Small line above the headline', type: 'text', help: '' },
      { key: 'hero_line1', label: 'Headline, first line', type: 'text', help: '' },
      { key: 'hero_line2', label: 'Headline, second line', type: 'text', help: 'Put *stars* around a word to make it the italic accent, e.g. *web* developer.' },
      { key: 'hero_big', label: 'Big word', type: 'text', help: 'The large word at the top of the page, for example: Portfolio' },
      { key: 'hero_urdu', label: 'Name in Urdu', type: 'text', help: 'Shown over the big name, for example: سمبل فاطمہ' },
      { key: 'hero_roles', label: 'Roles that type in and out', type: 'text', help: 'Separate with commas: web developer, front-end developer, PHP developer' },
      { key: 'hero_text', label: 'Intro paragraph', type: 'textarea', help: '' },
      { key: 'hero_cta', label: 'Button text', type: 'text', help: '' },
      { key: 'hero_hint_hover', label: 'Picture hint (computer)', type: 'text', help: '' },
      { key: 'hero_hint_touch', label: 'Picture hint (phone)', type: 'text', help: '' },
    ] },
    { name: 'Section statements', fields: [
      { key: 'about_big', label: 'About statement', type: 'textarea', help: 'Use *stars* for the italic accent.' },
      { key: 'about_text', label: 'About: about me (your own words)', type: 'textarea', help: 'A short paragraph about you, in the first person.' },
      { key: 'skills_big', label: 'Skills statement', type: 'textarea', help: '' },
      { key: 'projects_big', label: 'Projects statement', type: 'textarea', help: '' },
      { key: 'projects_kicker', label: 'Projects: label above the process cards', type: 'text', help: '' },
      { key: 'experience_big', label: 'Experience statement', type: 'textarea', help: '' },
      { key: 'experience_kicker', label: 'Experience: label above the team cards', type: 'text', help: '' },
    ] },
    { name: 'Footer', fields: [{ key: 'footer_tagline', label: 'Footer sentence', type: 'text', help: '' }] },
  ];

  async ngOnInit(): Promise<void> {
    try {
      const s = (await this.api.get<{ settings: Record<string, string> }>('/admin/settings')).settings;
      const v: Record<string, string> = {};
      for (const g of this.groups) for (const f of g.fields) v[f.key] = s[f.key] ?? '';
      this.values = v;
    } catch (e) { this.toast.fail(e); }
  }

  protected async save(): Promise<void> {
    const errs: Record<string, string> = {};
    for (const g of this.groups) for (const f of g.fields) {
      const v = (this.values[f.key] ?? '').trim();
      if (!v) errs[f.key] = 'This field cannot be empty.';
      else if (f.type === 'color' && !/^#[0-9a-fA-F]{6}$/.test(v)) errs[f.key] = 'Pick a colour.';
    }
    this.errors.set(errs);
    if (Object.keys(errs).length) { this.toast.error('Some fields need your attention.'); return; }
    try {
      const out: Record<string, string> = {};
      for (const k of Object.keys(this.values)) out[k] = this.values[k].trim();
      await this.api.put('/admin/settings', { settings: out });
      this.toast.success('Saved. The changes are live on your site.');
    } catch (e) { this.errors.set(this.toast.fail(e)); }
  }
}
