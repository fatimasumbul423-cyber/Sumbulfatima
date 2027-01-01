import { Injectable, signal } from '@angular/core';
import { ApiError } from './api';

export interface Toast { id: number; type: 'success' | 'error'; text: string }

/** Small messages in the corner of the admin panel (the PHP admin used flash messages). */
@Injectable({ providedIn: 'root' })
export class ToastService {
  readonly items = signal<Toast[]>([]);
  private seq = 0;

  success(text: string): void { this.add('success', text); }
  error(text: string): void { this.add('error', text); }

  dismiss(id: number): void {
    this.items.update((l) => l.filter((t) => t.id !== id));
  }

  /** Shows the error of a failed call and returns its field errors ({"errors":{...}}). */
  fail(e: unknown, fallback = 'Something went wrong. Please try again.'): Record<string, string> {
    if (e instanceof ApiError) {
      this.error(e.message || fallback);
      return e.errors;
    }
    this.error(fallback);
    return {};
  }

  private add(type: Toast['type'], text: string): void {
    const id = ++this.seq;
    this.items.update((l) => [...l, { id, type, text }]);
    setTimeout(() => this.dismiss(id), type === 'error' ? 7000 : 4000);
  }
}
