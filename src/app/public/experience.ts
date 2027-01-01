import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { cardDelay, stepDelay } from '../core/text';
import { BigText } from './big-text.component';
import { RevealDirective } from './reveal.directive';
import { SiteService } from './site.service';

@Component({
  selector: 'section[app-experience]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BigText, RevealDirective],
  host: { class: 'dk', id: 'experience' },
  template: `
    <div class="wrap">
      <h2 class="rv"><small>04</small>Experience</h2>
      <p app-big class="rv" style="--d:.1s" [text]="site.setting('experience_big')"></p>
      <div class="tl">
        @for (x of items(); track x.id; let i = $index) {
          <article class="rv" [style.--d]="step(i, 0.15)"><h3>{{ x.title }}</h3><div class="when">{{ x.period }}</div><ul>@for (p of x.points; track $index) {<li>{{ p }}</li>}</ul></article>
        }
      </div>
      <p class="kicker rv">{{ site.setting('experience_kicker') }}</p>
      <div class="cards">
        @for (c of cards(); track c.id; let i = $index) {
          <div class="card rv" [style.--d]="delay(i)"><b>{{ c.title }}</b><p>{{ c.body }}</p></div>
        }
      </div>
    </div>`,
})
export class Experience {
  protected readonly site = inject(SiteService);
  protected readonly delay = cardDelay;
  protected readonly step = stepDelay;
  protected readonly items = computed(() => this.site.data()?.experiences ?? []);
  protected readonly cards = computed(() => this.site.data()?.cards.experience ?? []);
}
