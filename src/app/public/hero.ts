import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { SiteService } from './site.service';

interface HeadWord { i: number; text: string }

/** Hero: eyebrow, big name with the Urdu name over it, typing role line, intro and the colour-reveal picture. */
@Component({
  selector: 'section[app-hero]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'hero dk', id: 'top' },
  template: `
    <span class="star s1">✦</span><span class="star s2">✦</span><span class="star s3">✦</span><span class="star s4">✦</span>
    <div class="wrap">
      <div>
        <span class="tag">Portfolio · Open to work <i></i></span>
        <div class="hblock">
          <svg class="orbit" viewBox="0 0 600 180" preserveAspectRatio="none" aria-hidden="true">
            <path d="M430 28C560 15 620 45 560 78 480 125 220 170 80 158-40 146 0 95 130 62"/>
            <path class="run" pathLength="100" d="M430 28C560 15 620 45 560 78 480 125 220 170 80 158-40 146 0 95 130 62"/>
            <path class="thin" d="M250 172C370 175 450 140 520 152"/>
            <path class="thin" d="M490 158c-12-22 18-28 18-8 8-20 36-8 14 12l-22 18z"/>
          </svg>
          <h1 [attr.aria-label]="label()">
            <span class="hname" aria-hidden="true">@for (w of words(); track w.i) {<span class="w"><span>{{ w.text }}</span></span>&ngsp;}</span>
            <span class="hur" lang="ur" dir="rtl" aria-hidden="true">{{ urdu() }}</span>
          </h1>
        </div>
        <ul class="roles"><li>Full Stack <b>Developer</b></li><li>Creative Coder</li><li>Student</li></ul>
        <p>{{ site.setting('hero_text') }}</p>
        <div class="acts">
          <a class="pill main" href="#projects">&lt;/&gt; View selected work →</a>
        </div>
      </div>
      <img class="mascot" src="assets/img/mascot.webp?v=3" width="366" height="304" alt="Hooded chibi coder with a laptop">
    </div>
    <div class="social">
      @for (l of links; track l.key) {
        @if (l.key === 'email' || site.setting(l.key)) {<a [href]="l.key === 'email' ? 'https://mail.google.com/mail/?view=cm&fs=1&to=fatimasumbul423@gmail.com' : site.setting(l.key)" target="_blank" rel="noopener" [attr.aria-label]="l.label"><i [class]="l.key" aria-hidden="true"></i></a>}
      }
    </div>
    <span class="scroll">Scroll Down<b>︾</b></span>`,
})
export class Hero {
  protected readonly site = inject(SiteService);

  protected readonly links = [
    { key: 'github_url', label: 'GitHub', d: 'M9 19c-4 1.3-4-2-6-2.5M15 22v-3.5c0-1 .1-1.4-.5-2 3-.3 6-1.500 6-6.500a5 5 0 0 0-1.3-3.500 4.600 4.600 0 0 0-.1-3.500s-1.100-.3-3.600 1.4a12 12 0 0 0-6.500 0C6.500 2.700 5.400 3 5.400 3a4.600 4.600 0 0 0-.1 3.500A5 5 0 0 0 4 10c0 5 3 6.200 6 6.500-.6.600-.6 1.200-.5 2V22' },
    { key: 'linkedin_url', label: 'LinkedIn', d: 'M5 10v9M5 5v.1M10 19v-9M10 14c0-5 9-6 9 0v5' },
    { key: 'email', label: 'Email', d: 'M8 3h8a5 5 0 0 1 5 5v8a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5V8a5 5 0 0 1 5-5zM12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM17.500 6.500v.1' },
  ];
  private readonly big = computed(() => this.site.setting('hero_big') || 'Portfolio');
  protected readonly urdu = computed(() => this.site.setting('hero_urdu') || 'سمبل فاطمہ');
  protected readonly label = computed(
    () => `${this.big()} – ${this.site.setting('hero_line1').replace(/[ ,.]+$/, '')}, web developer`,
  );

  protected readonly words = computed<HeadWord[]>(() =>
    this.big()
      .trim()
      .split(/\s+/)
      .map((w, i) => ({ i, text: w.replace(/\*/g, '') })),
  );
}
