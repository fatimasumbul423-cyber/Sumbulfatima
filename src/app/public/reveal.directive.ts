import { Directive, ElementRef, OnDestroy, afterNextRender, inject } from '@angular/core';

/**
 * Reveal-on-scroll: adds the class "in" to every .rv / .tl element once it is on screen
 * (the CSS fades and lifts it in). Port of the first block of main.js.
 */
@Directive({ selector: '.rv, .tl' })
export class RevealDirective implements OnDestroy {
  private static io: IntersectionObserver | null = null;
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private timer = 0;

  constructor() {
    afterNextRender(() => {
      const el = this.el;
      if (!('IntersectionObserver' in window)) {
        el.classList.add('in');
        return;
      }
      RevealDirective.io ??= new IntersectionObserver(
        (entries) => {
          for (const e of entries) {
            if (e.isIntersecting) {
              e.target.classList.add('in');
              RevealDirective.io?.unobserve(e.target);
            }
          }
        },
        { threshold: 0.05 },
      );
      RevealDirective.io.observe(el);
      // Safety net: anything already visible after a moment is shown.
      this.timer = window.setTimeout(() => {
        if (el.classList.contains('in')) return;
        const r = el.getBoundingClientRect();
        if (r.top < innerHeight && r.bottom > 0) el.classList.add('in');
      }, 1200);
    });
  }

  ngOnDestroy(): void {
    clearTimeout(this.timer);
    RevealDirective.io?.unobserve(this.el);
  }
}
