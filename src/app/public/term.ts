import { ChangeDetectionStrategy, Component, OnDestroy, inject, signal } from '@angular/core';
import { reducedMotion } from '../core/text';
import { THEMES, ThemeKey, ThemeService } from './theme.service';

/** The floating "terminal" that switches the colour theme (port of theme-terminal.php + main.js). */
@Component({
  selector: 'div[app-term]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'term', id: 'term', role: 'region', 'aria-label': 'Colour theme picker', '[class.min]': 'min()' },
  template: `
    <div class="tbar"><i></i><i></i><i></i><span>theme.sh</span><button class="tmin" id="tmin" type="button" [attr.aria-label]="min() ? 'Open theme terminal' : 'Minimise terminal'" [attr.aria-expanded]="!min()" (click)="min.set(!min())">{{ min() ? '+' : '–' }}</button></div>
    <div class="tbody">
      <div class="tcmd"><b>$</b> theme --list</div>
      <div class="opts" role="group" aria-label="Colour themes">
        @for (t of themes; track t.key) {
          <button type="button" [attr.data-k]="t.key" [attr.aria-pressed]="theme.current() === t.key" (click)="pick(t.key)"><span class="sw">@for (c of t.swatches; track $index) {<i [style.background]="c"></i>}</span>{{ t.label }}</button>
        }
      </div>
      <div class="tout" id="tout" role="status" aria-live="polite">{{ out() }}</div>
    </div>`,
})
export class Term implements OnDestroy {
  protected readonly theme = inject(ThemeService);
  protected readonly themes = THEMES;
  protected readonly min = signal(true);
  protected readonly out = signal('$ pick a palette');
  private typer = 0;

  protected pick(key: ThemeKey): void {
    const t = this.theme.set(key);
    if (t) this.say('$ theme --set ' + t.label + '\n✓ applied');
  }

  /** Types the answer out letter by letter (instantly with reduced motion). */
  private say(text: string): void {
    clearInterval(this.typer);
    if (reducedMotion()) {
      this.out.set(text);
      return;
    }
    let i = 0;
    this.out.set('');
    this.typer = window.setInterval(() => {
      i++;
      this.out.set(text.slice(0, i));
      if (i >= text.length) clearInterval(this.typer);
    }, 22);
  }

  ngOnDestroy(): void {
    clearInterval(this.typer);
  }
}
