import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { emSegments } from '../core/text';

interface Part { sp: boolean; em: boolean; t: string; k: number }

/**
 * The large statement of a section. *word* becomes <em>, and every word is its own span (.wd)
 * so the CSS can slide them in one after another (what main.js split() did in the PHP version).
 * Only text nodes are rendered, so the data can never inject HTML.
 */
@Component({
  selector: 'p[app-big]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'big' },
  template: `@for (p of parts(); track $index) {@if (p.sp) {&ngsp;} @else if (p.em) {<em><span class="wd" [style.--k]="p.k">{{ p.t }}</span></em>} @else {<span class="wd" [style.--k]="p.k">{{ p.t }}</span>}}`,
})
export class BigText {
  readonly text = input<string>('');

  readonly parts = computed<Part[]>(() => {
    let k = 0;
    const out: Part[] = [];
    for (const seg of emSegments(this.text())) {
      for (const t of seg.text.split(/(\s+)/)) {
        if (t === '') continue;
        out.push(/^\s+$/.test(t) ? { sp: true, em: false, t: ' ', k: 0 } : { sp: false, em: seg.em, t, k: k++ });
      }
    }
    return out;
  });
}
