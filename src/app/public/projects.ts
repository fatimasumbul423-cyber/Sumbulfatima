import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { cardDelay, stepDelay } from '../core/text';
import { BigText } from './big-text.component';
import { RevealDirective } from './reveal.directive';
import { SiteService } from './site.service';

@Component({
  selector: 'section[app-projects]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BigText, RevealDirective],
  host: { class: 'lt', id: 'projects' },
  template: `
    <div class="wrap">
      <h2 class="rv"><small>03</small>Projects</h2>
      <p app-big class="rv" style="--d:.1s" [text]="site.setting('projects_big')"></p>
      <div>
        @for (p of projects(); track p.id; let i = $index) {
          <div class="row rv" [style.--d]="step(i, 0.12)" [attr.data-site]="p.url || null"><span class="n">{{ pad(i + 1) }}</span><div><h3>{{ p.title }}</h3><small>{{ p.tech }}</small></div><p>{{ p.description }}@if (p.meta) {<span class="meta">{{ p.meta }}</span>}</p><a [href]="p.url || site.githubHref()" target="_blank" rel="noopener" [attr.aria-label]="'View ' + p.title"><span>↗</span></a></div>
        }
      </div>
      <p class="kicker rv">{{ site.setting('projects_kicker') }}</p>
      <div class="cards">
        @for (c of cards(); track c.id; let i = $index) {
          <div class="card rv" [style.--d]="delay(i)"><b>{{ c.title }}</b><p>{{ c.body }}</p></div>
        }
      </div>
      <p class="more rv">More experiments and code live on <a [href]="site.githubHref()" target="_blank" rel="noopener">GitHub</a>.</p>
    </div>`,
})
export class Projects {
  protected readonly site = inject(SiteService);
  protected readonly delay = cardDelay;
  protected readonly step = stepDelay;
  protected readonly projects = computed(() => this.site.data()?.projects ?? []);
  protected readonly cards = computed(() => this.site.data()?.cards.projects ?? []);
  protected pad = (n: number): string => String(n).padStart(2, '0');
}
