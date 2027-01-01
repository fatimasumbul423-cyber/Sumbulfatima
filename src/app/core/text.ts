/** Text helpers shared by the public site and the admin panel. */

export interface Seg { text: string; em: boolean }

/**
 * Port of the PHP em(): "a *word* here" -> [{a ,false},{word,true},{ here,false}].
 * Nothing is turned into HTML: the template renders the segments as text, so it is always escaped.
 */
export function emSegments(value: string | null | undefined): Seg[] {
  const text = value ?? '';
  const out: Seg[] = [];
  let last = 0;
  for (const m of text.matchAll(/\*([^*]+)\*/g)) {
    const at = m.index ?? 0;
    if (at > last) out.push({ text: text.slice(last, at), em: false });
    out.push({ text: m[1], em: true });
    last = at + m[0].length;
  }
  if (last < text.length) out.push({ text: text.slice(last), em: false });
  return out;
}

/** 0.1 -> ".1s", 0.25 -> ".25s" (PHP css_seconds). */
export function cssSeconds(seconds: number): string {
  const n = (Math.round(seconds * 100) / 100).toFixed(2).replace(/0+$/, '').replace(/\.$/, '');
  return n.replace(/^0+/, '') + 's';
}

/** Reveal delay of the cards of a row: .1s, .25s, .4s */
export function cardDelay(index: number): string {
  return cssSeconds(0.1 + 0.15 * index);
}

/** Delay of list items that reveal one after another (the first has none). */
export function stepDelay(index: number, step: number): string | null {
  return index === 0 ? null : cssSeconds(step * index);
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const isEmail = (v: string): boolean => EMAIL.test(v) && v.length <= 190;

export interface ContactLinkView {
  label: string;
  href: string;
  text: string;
  external: boolean;
  /** Set for Gmail addresses: the click opens a Gmail compose window. */
  gmail: string;
}

/** Port of PHP contact_link(). */
export function contactLink(label: string, value: string): ContactLinkView {
  const isMail = isEmail(value);
  const text = isMail ? value : value.replace(/^https?:\/\/(www\.)?/i, '').replace(/\/+$/, '');
  return {
    label,
    href: isMail ? 'mailto:' + value + '?subject=' + encodeURIComponent('Project enquiry') : value,
    text,
    external: !isMail,
    gmail: isMail && /@(gmail|googlemail)\.com$/i.test(value) ? value : '',
  };
}

/** Click handler for links with a Gmail address: open the Gmail compose window, else fall back to mailto. */
export function openGmail(ev: Event, link: ContactLinkView): void {
  if (!link.gmail) return;
  ev.preventDefault();
  const u =
    'https://mail.google.com/mail/?view=cm&fs=1&to=' + encodeURIComponent(link.gmail) + '&su=' + encodeURIComponent('Project enquiry');
  if (!window.open(u, '_blank', 'noopener')) location.href = link.href;
}

/** Splits "a, b, c" into a clean unique list (PHP split_list). */
export function splitList(text: string, separator: string | RegExp = ',', maxLength = 80, maxItems = 30): string[] {
  const items: string[] = [];
  for (const part of text.replace(/\r/g, '').split(separator)) {
    const p = part.trim().slice(0, maxLength);
    if (p !== '' && !items.includes(p)) items.push(p);
  }
  return items.slice(0, maxItems);
}

/** True for an empty value or an http(s) address. */
export function validUrl(url: string): boolean {
  if (url === '') return true;
  try {
    const u = new URL(url);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
}

export const reducedMotion = (): boolean =>
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
