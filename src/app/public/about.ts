import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { cardDelay } from '../core/text';
import { BigText } from './big-text.component';
import { RevealDirective } from './reveal.directive';
import { SiteService } from './site.service';

const ABOUT_DEFAULT =
  "I'm Sumbul Fatima, a web developer who enjoys turning ideas into fast, tidy websites. I work with PHP, WordPress, ASP.NET and Angular, and I care about the small details: clear layouts, readable code and pages that feel good to use on any screen.";

@Component({
  selector: 'section[app-about]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BigText, RevealDirective],
  host: { class: 'lt', id: 'about' },
  template: `
    <div class="wrap">
      <h2 class="rv"><small>01</small>About</h2>
      <p app-big class="rv" style="--d:.1s" [text]="site.setting('about_big')"></p>
      <p class="about-text rv" style="--d:.15s">{{ text() }}</p>
      <ul class="stats rv" style="--d:.2s">
        @for (s of stats(); track s.l) {<li><b>{{ s.n }}</b><span>{{ s.l }}</span></li>}
      </ul>
      <div class="cards">
        @for (c of cards(); track c.id; let i = $index) {
          <div class="card rv" [style.--d]="delay(i)"><b>{{ c.title }}</b><p>{{ c.body }}</p></div>
        }
      </div>
    </div>`,
})
export class About {
  protected readonly site = inject(SiteService);
  protected readonly delay = cardDelay;
  protected readonly text = computed(() => this.site.setting('about_text') || ABOUT_DEFAULT);
  protected readonly cards = computed(() => this.site.data()?.cards.about ?? []);
  protected readonly stats = computed(() => {
    const s = this.site.data()?.stats;
    return [
      { n: s?.projects ?? 0, l: 'Projects built' },
      { n: s?.skills ?? 0, l: 'Skills & tools' },
      { n: s?.experiences ?? 0, l: 'Roles & studies' },
    ];
  });
}
