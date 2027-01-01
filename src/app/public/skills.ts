import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { cardDelay } from '../core/text';
import { BigText } from './big-text.component';
import { RevealDirective } from './reveal.directive';
import { SiteService } from './site.service';

@Component({
  selector: 'section[app-skills]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BigText, RevealDirective],
  host: { class: 'dk skills', id: 'skills' },
  template: `
    <div class="wrap"><h2 class="rv"><small>02</small>Skills</h2>
      <p app-big class="rv" style="--d:.1s" [text]="site.setting('skills_big')"></p></div>
    <div class="mq rv" role="img" [attr.aria-label]="line1().join(', ')"><div class="track">@for (c of copies1; track c) {<div class="set" [attr.aria-hidden]="c > 0 ? 'true' : null">@for (w of line1(); track $index) {<span>{{ w }}</span>}</div>}</div></div>
    <div class="mq rev rv" style="--d:.15s" aria-hidden="true"><div class="track">@for (c of copies2; track c) {<div class="set" [attr.aria-hidden]="c > 0 ? 'true' : null">@for (w of line2(); track $index) {<span>{{ w }}</span>}</div>}</div></div>
    <div class="wrap">
      <div class="cards">
        @for (g of groups(); track g.id; let i = $index) {
          <div class="card rv" [style.--d]="delay(i)"><b>{{ g.title }}</b><p>{{ g.description }}</p><ul class="tags">@for (t of g.skills; track $index) {<li>{{ t }}</li>}</ul></div>
        }
      </div>
    </div>`,
})
export class Skills {
  protected readonly site = inject(SiteService);
  protected readonly delay = cardDelay;
  /** The words are repeated so the scrolling loop never shows a gap (2 and 4 copies, as in PHP). */
  protected readonly copies1 = [0, 1];
  protected readonly copies2 = [0, 1, 2, 3];
  protected readonly line1 = computed(() => this.site.data()?.marquee.line1 ?? []);
  protected readonly line2 = computed(() => this.site.data()?.marquee.line2 ?? []);
  protected readonly groups = computed(() => this.site.data()?.skillGroups ?? []);
}
