import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { openGmail } from '../core/text';
import { NAV_ITEMS } from './nav';
import { SiteService } from './site.service';

@Component({
  selector: 'footer[app-footer]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="wrap">
      <div class="foot">
        <div><a class="flogo" href="#top">{{ site.setting('site_name') }}</a><p>{{ site.setting('footer_tagline') }}</p></div>
        <nav aria-label="Footer"><h3>Explore</h3><ul>@for (n of items; track n.id) {<li><a [href]="'#' + n.id">{{ n.label }}</a></li>}</ul></nav>
        <div><h3>Connect</h3><ul>
          @for (l of site.links(); track $index) {
            <li><a [href]="l.href" [attr.target]="l.external ? '_blank' : null" [attr.rel]="l.external ? 'noopener' : null" (click)="gmail($event, l)">{{ l.external ? cap(l.label) : l.text }}</a></li>
          }
        </ul></div>
      </div>
      <div class="fbase"><span>© {{ year }} {{ site.setting('site_name') }}. All rights reserved.</span><a href="#top">Back to top</a></div>
    </div>`,
})
export class Footer {
  protected readonly site = inject(SiteService);
  protected readonly items = NAV_ITEMS;
  protected readonly year = new Date().getFullYear();
  protected readonly gmail = openGmail;
  protected cap = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);
}
