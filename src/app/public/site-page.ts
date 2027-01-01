import { ChangeDetectionStrategy, Component, OnDestroy, effect, inject, untracked } from '@angular/core';
import { Title, Meta } from '@angular/platform-browser';
import { About } from './about';
import { Contact } from './contact';
import { startEffects } from './effects';
import { Experience } from './experience';
import { Footer } from './footer';
import { Hero } from './hero';
import { Nav } from './nav';
import { Projects } from './projects';
import { SiteService } from './site.service';
import { Skills } from './skills';
import { Term } from './term';
import { ThemeService } from './theme.service';

/** The whole public page: skip link, progress bar, nav, sections, footer and theme terminal. */
@Component({
  selector: 'app-site-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Nav, Hero, About, Skills, Projects, Experience, Contact, Footer, Term],
  template: `
    <a class="skip" href="#about">Skip to content</a>
    <div id="bar"></div>
    <nav app-nav></nav>
    @if (site.data()) {
      <main>
        <section app-hero></section>
        <section app-about></section>
        <section app-skills></section>
        <section app-projects></section>
        <section app-experience></section>
        <section app-contact></section>
      </main>
      <footer app-footer></footer>
      <div app-term></div>
    } @else if (site.error()) {
      <main style="padding:120px 24px;text-align:center;color:var(--w,#fff)">
        <h1 style="font-size:1.5rem;margin:0 0 12px">The site could not be loaded</h1>
        <p>{{ site.error() }}</p>
        <button type="button" class="btn" (click)="site.load()">Try again</button>
      </main>
    }`,
})
export class SitePage implements OnDestroy {
  protected readonly site = inject(SiteService);
  private readonly theme = inject(ThemeService);
  private readonly title = inject(Title);
  private readonly meta = inject(Meta);
  private stop: (() => void) | null = null;
  private started = false;

  constructor() {
    void this.site.load();
    effect(() => {
      const d = this.site.data();
      if (!d) return;
      untracked(() => {
        this.title.setTitle(this.site.setting('site_title') || 'Portfolio');
        this.meta.updateTag({ name: 'description', content: this.site.setting('meta_description') });
        this.theme.restore();
        if (!this.started) {
          this.started = true;
          // wait for the sections to be in the DOM
          setTimeout(() => { this.stop = startEffects(); }, 60);
        }
      });
    });
  }

  ngOnDestroy(): void {
    this.stop?.();
  }
}
