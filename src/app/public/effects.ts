/**
 * Page behaviour that needs the real DOM (port of the scroll / pointer parts of main.js):
 * progress bar, sticky sections with the scale-out effect, scroll spy, hero colour reveal,
 * reliable anchor scrolling and the project hover preview card.
 * `startEffects()` returns a function that removes every listener again.
 */
export function startEffects(): () => void {
  const off: Array<() => void> = [];
  const on = <T extends EventTarget>(t: T, ev: string, fn: EventListenerOrEventListenerObject, opt?: AddEventListenerOptions): void => {
    t.addEventListener(ev, fn, opt);
    off.push(() => t.removeEventListener(ev, fn, opt));
  };
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const d = document.documentElement;

  /* ---- progress bar, scroll hint, scale-out of the section underneath ---- */
  const bar = document.getElementById('bar');
  const hint = document.querySelector<HTMLElement>('.scroll');
  const secs = Array.from(document.querySelectorAll<HTMLElement>('main > section'));
  let busy = false;
  const tops = (): void => secs.forEach((x) => { x.style.position = 'sticky'; x.style.top = Math.min(0, innerHeight - x.offsetHeight) + 'px'; });
  if (!calm) {
    tops();
    on(window, 'resize', tops);
    on(window, 'load', tops);
    if ('ResizeObserver' in window) {
      const ro = new ResizeObserver(tops);
      secs.forEach((x) => ro.observe(x));
      off.push(() => ro.disconnect());
    }
  }
  const frame = (): void => {
    busy = false;
    if (bar) bar.style.transform = `scaleX(${d.scrollTop / (d.scrollHeight - d.clientHeight || 1)})`;
    if (calm) return;
    if (hint) hint.style.opacity = String(Math.max(0, 1 - Math.min(d.scrollTop / innerHeight, 1) * 4));
    secs.forEach((x, i) => {
      const nx = secs[i + 1];
      const w = x.querySelector<HTMLElement>('.wrap');
      if (!nx || !w) return;
      const q = Math.min(Math.max(1 - nx.getBoundingClientRect().top / innerHeight, 0), 1);
      w.style.transform = `scale(${1 - q * 0.07}) translateY(${q * -26}px)`;
      w.style.opacity = String(1 - q * 0.7);
    });
  };
  on(window, 'scroll', () => { if (!busy) { busy = true; requestAnimationFrame(frame); } }, { passive: true });
  on(window, 'resize', frame);
  frame();

  /* ---- scroll spy: marks the nav link of the section in view ---- */
  const links = new Map<string, Element>();
  document.querySelectorAll<HTMLAnchorElement>('nav.top ul a').forEach((a) => links.set(a.getAttribute('href')!.slice(1), a));
  if ('IntersectionObserver' in window) {
    const spy = new IntersectionObserver(
      (es) => es.forEach((e) => { if (e.isIntersecting) links.forEach((el, id) => el.classList.toggle('on', id === e.target.id)); }),
      { rootMargin: '-45% 0px -50% 0px' },
    );
    document.querySelectorAll('main section[id]').forEach((x) => spy.observe(x));
    off.push(() => spy.disconnect());
  }

  /* ---- hero: pointer reveals the colour picture ---- */
  const hero = document.querySelector<HTMLElement>('.hero');
  if (hero) {
    on(hero, 'pointermove', (e) => {
      const p = e as PointerEvent, r = hero.getBoundingClientRect(), x = p.clientX - r.left, y = p.clientY - r.top;
      hero.style.setProperty('--mx', Math.round(x) + 'px');
      hero.style.setProperty('--my', Math.round(y) + 'px');
      if (!calm) {
        hero.style.setProperty('--tx', Math.round((x / r.width - 0.5) * -28) + 'px');
        hero.style.setProperty('--ty', Math.round((y / r.height - 0.5) * -18) + 'px');
      }
      hero.classList.add('on');
    });
    ['pointerleave', 'pointercancel'].forEach((t) => on(hero, t, () => hero.classList.remove('on')));
  }

  /* ---- anchor links: reliable smooth scroll (the hero is sticky, so native #top fails) ---- */
  let raf = 0;
  const target = (id: string): number | null => {
    if (id === 'top') return 0;
    const s = document.getElementById(id);
    return s ? Math.max(0, Math.round(s.getBoundingClientRect().top + window.pageYOffset)) : null;
  };
  const go = (id: string): boolean => {
    const y0 = window.pageYOffset, t0 = target(id);
    if (t0 === null) return false;
    if (calm) { window.scrollTo(0, t0); return true; }
    const st = performance.now(), dur = Math.min(1100, Math.max(450, Math.abs(t0 - y0) * 0.35));
    cancelAnimationFrame(raf);
    const step = (now: number): void => {
      const k = Math.min((now - st) / dur, 1), e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      window.scrollTo(0, y0 + ((target(id) ?? t0) - y0) * e);
      if (k < 1) raf = requestAnimationFrame(step); else window.scrollTo(0, target(id) ?? t0);
    };
    raf = requestAnimationFrame(step);
    return true;
  };
  d.style.scrollBehavior = 'auto';
  on(document, 'click', (ev) => {
    const e = ev as MouseEvent;
    const a = (e.target as Element | null)?.closest?.('a[href^="#"]');
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey) return;
    const id = a.getAttribute('href')!.slice(1);
    if (id && go(id)) { e.preventDefault(); try { history.replaceState(null, '', '#' + id); } catch { /* ignore */ } }
  });
  ['wheel', 'touchstart', 'keydown'].forEach((n) => on(window, n, () => cancelAnimationFrame(raf), { passive: true }));
  off.push(() => cancelAnimationFrame(raf));

  /* ---- project rows: preview card that follows the pointer ---- */
  if (matchMedia('(hover:hover) and (pointer:fine)').matches) {
    const rows = document.querySelectorAll<HTMLElement>('#projects .row');
    if (rows.length) {
      const pv = document.createElement('div');
      pv.id = 'pv';
      pv.setAttribute('aria-hidden', 'true');
      const mk = (tag: string, cls?: string): HTMLElement => { const n = document.createElement(tag); if (cls) n.className = cls; return n; };
      const bar2 = mk('div', 'pv-bar'); bar2.append(mk('i'), mk('i'), mk('i')); const barText = mk('span'); bar2.append(barText);
      const shot = mk('div', 'pv-shot'); shot.hidden = true; const img = document.createElement('img'); img.alt = ''; img.loading = 'lazy'; shot.append(img);
      const body = mk('div', 'pv-body'); const bT = mk('b'), bE = mk('em'), bP = mk('p'), bS = mk('small'); body.append(bT, bE, bP, bS);
      pv.append(bar2, shot, body);
      document.body.appendChild(pv);
      off.push(() => pv.remove());
      let x = 0, y = 0, cx = 0, cy = 0, live = false, loop = 0;
      const put = (): void => {
        cx += (x - cx) * 0.16; cy += (y - cy) * 0.16;
        const w = pv.offsetWidth, h = pv.offsetHeight;
        let px = cx + 26;
        if (px + w > innerWidth - 12) px = cx - w - 26;
        const py = Math.max(12, Math.min(innerHeight - h - 12, cy - h / 2));
        pv.style.transform = `translate(${px}px,${py}px)`;
        loop = live ? requestAnimationFrame(put) : 0;
      };
      rows.forEach((r) => {
        on(r, 'mouseenter', (ev) => {
          const m = ev as MouseEvent, t = (s: string): string => r.querySelector(s)?.textContent ?? '';
          bT.textContent = t('h3'); bE.textContent = t('h3+small');
          const p = r.querySelector('p');
          bP.textContent = p?.firstChild?.textContent ?? ''; bS.textContent = t('.meta');
          barText.textContent = t('.n') + ' / ' + ('0' + rows.length).slice(-2);
          const site = r.getAttribute('data-site');
          if (site) {
            barText.textContent = site.replace(/^https?:\/\//, '').replace(/\/$/, '');
            if (img.getAttribute('data-u') !== site) {
              img.setAttribute('data-u', site);
              img.removeAttribute('src');
              img.src = 'https://s.wordpress.com/mshots/v1/' + encodeURIComponent(site) + '?w=640&h=400';
            }
            img.onerror = () => { shot.hidden = true; pv.classList.remove('shot'); };
            shot.hidden = false; pv.classList.add('shot');
            [4000, 9000].forEach((ms) => setTimeout(() => {
              if (live && img.getAttribute('data-u') === site) img.src = 'https://s.wordpress.com/mshots/v1/' + encodeURIComponent(site) + '?w=640&h=400&r=' + ms;
            }, ms));
          } else { shot.hidden = true; pv.classList.remove('shot'); }
          if (!live) { cx = x = m.clientX; cy = y = m.clientY; }
          live = true; pv.classList.add('on');
          if (!loop) loop = requestAnimationFrame(put);
        });
        on(r, 'mousemove', (ev) => { x = (ev as MouseEvent).clientX; y = (ev as MouseEvent).clientY; });
        on(r, 'mouseleave', () => { live = false; pv.classList.remove('on'); });
      });
    }
  }

  /* ---- extra motion: cursor glow, count-up numbers, card tilt, magnetic buttons ---- */
  if (!calm) {
    if (matchMedia('(hover:hover) and (pointer:fine)').matches) {
      // soft light that follows the pointer
      const glow = document.createElement('div');
      glow.id = 'glow';
      glow.setAttribute('aria-hidden', 'true');
      document.body.appendChild(glow);
      off.push(() => glow.remove());
      let gx = innerWidth / 2, gy = innerHeight / 2, tx = gx, ty = gy, gl = 0;
      const gtick = (): void => {
        gx += (tx - gx) * 0.12; gy += (ty - gy) * 0.12;
        glow.style.transform = `translate3d(${gx}px,${gy}px,0)`;
        gl = requestAnimationFrame(gtick);
      };
      on(window, 'pointermove', (e) => { const p = e as PointerEvent; tx = p.clientX; ty = p.clientY; glow.classList.add('on'); if (!gl) gl = requestAnimationFrame(gtick); }, { passive: true });
      on(document.documentElement, 'pointerleave', () => glow.classList.remove('on'));
      off.push(() => cancelAnimationFrame(gl));

      // 3D tilt on cards
      document.querySelectorAll<HTMLElement>('.card').forEach((c) => {
        on(c, 'pointermove', (e) => {
          const p = e as PointerEvent, r = c.getBoundingClientRect();
          c.style.setProperty('--ry', ((p.clientX - r.left) / r.width - 0.5) * 12 + 'deg');
          c.style.setProperty('--rx', (0.5 - (p.clientY - r.top) / r.height) * 10 + 'deg');
        });
        on(c, 'pointerleave', () => { c.style.setProperty('--rx', '0deg'); c.style.setProperty('--ry', '0deg'); });
      });

      // magnetic buttons / links
      document.querySelectorAll<HTMLElement>('.btn, .mail, .flogo').forEach((m) => {
        on(m, 'pointermove', (e) => {
          const p = e as PointerEvent, r = m.getBoundingClientRect();
          m.style.translate = `${(p.clientX - (r.left + r.width / 2)) * 0.22}px ${(p.clientY - (r.top + r.height / 2)) * 0.3}px`;
        });
        on(m, 'pointerleave', () => { m.style.translate = ''; });
      });
    }

    // numbers count up when they scroll into view
    const nums = Array.from(document.querySelectorAll<HTMLElement>('.stats b'));
    if (nums.length && 'IntersectionObserver' in window) {
      const run = (el: HTMLElement): void => {
        const m = /^(\D*)(\d+(?:\.\d+)?)(.*)$/.exec((el.textContent ?? '').trim());
        if (!m) return;
        const end = parseFloat(m[2]), dec = (m[2].split('.')[1] ?? '').length, t0 = performance.now(), dur = 1600;
        const step = (now: number): void => {
          const k = Math.min((now - t0) / dur, 1), e = 1 - Math.pow(1 - k, 4);
          el.textContent = m[1] + (end * e).toFixed(dec) + m[3];
          if (k < 1) requestAnimationFrame(step);
        };
        el.textContent = m[1] + (0).toFixed(dec) + m[3];
        requestAnimationFrame(step);
      };
      const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { run(e.target as HTMLElement); io.unobserve(e.target); } }), { threshold: 0.6 });
      nums.forEach((n) => io.observe(n));
      off.push(() => io.disconnect());
    }
  }

  return () => off.forEach((f) => f());
}
