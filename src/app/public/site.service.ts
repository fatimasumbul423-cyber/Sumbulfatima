import { Injectable, computed, inject, signal } from '@angular/core';
import { Api, ApiError } from '../core/api';
import { SiteData } from '../core/models';
import { ContactLinkView, contactLink } from '../core/text';

/** Loads GET /api/site once and exposes it with the helpers the sections need. */
@Injectable({ providedIn: 'root' })
export class SiteService {
  private readonly api = inject(Api);

  readonly data = signal<SiteData | null>(null);
  readonly error = signal<string | null>(null);

  readonly links = computed<ContactLinkView[]>(() =>
    (this.data()?.contactLinks ?? []).map((l) => contactLink(l.label, l.value)),
  );

  async load(): Promise<void> {
    this.error.set(null);
    try {
      this.data.set(await this.api.get<SiteData>('/site'));
    } catch (e) {
      this.error.set(e instanceof ApiError ? e.message : 'The site data could not be loaded.');
    }
  }

  /** Port of PHP setting(): a stored value, or the default when it is missing. */
  setting(key: string, fallback = ''): string {
    return this.data()?.settings[key] ?? fallback;
  }

  /** Port of PHP contact_href(): the href of the contact link with this label (case-insensitive). */
  contactHref(label: string): string {
    return this.links().find((l) => l.label.toLowerCase() === label.toLowerCase())?.href ?? '';
  }

  githubHref(): string {
    return this.contactHref('github') || this.setting('github_url');
  }
}
