import { HttpClient, HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, firstValueFrom } from 'rxjs';

/** All requests go to /api (proxied to the API by `ng serve`, same origin in production). */
export const API_BASE = '/api';

/** Sends the admin cookie with every request. */
export const credentialsInterceptor: HttpInterceptorFn = (req, next) => next(req.clone({ withCredentials: true }));

/** A failed call: HTTP status, the {"error"} text and the field errors of {"errors":{...}}. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly errors: Record<string, string> = {},
  ) {
    super(message);
  }
}

function toApiError(e: unknown): ApiError {
  if (e instanceof ApiError) return e;
  if (e instanceof HttpErrorResponse) {
    const body = e.error as { error?: string; errors?: Record<string, string>; message?: string } | null;
    const errors = body && typeof body === 'object' && body.errors && typeof body.errors === 'object' ? body.errors : {};
    let msg = body && typeof body === 'object' ? (body.error ?? body.message ?? '') : '';
    if (!msg && Object.keys(errors).length) msg = 'Please check the highlighted fields.';
    if (!msg) {
      msg = e.status === 0 ? 'Network error. Please check your connection and try again.' : `The server answered with an error (${e.status}).`;
    }
    return new ApiError(e.status, msg, errors);
  }
  return new ApiError(0, e instanceof Error ? e.message : 'Something went wrong.');
}

/** Thin wrapper over HttpClient that turns failures into ApiError. */
@Injectable({ providedIn: 'root' })
export class Api {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);

  private run<T>(req: Observable<T>, path = ''): Promise<T> {
    return firstValueFrom(req).catch((e) => {
      const err = toApiError(e);
      // A session that ran out while working in the admin panel: back to the login page.
      if (err.status === 401 && path.startsWith('/admin/') && path !== '/admin/login' && path !== '/admin/me') {
        void this.router.navigateByUrl('/admin/login');
      }
      throw err;
    });
  }

  get<T>(path: string, params?: Record<string, string>): Promise<T> {
    return this.run(this.http.get<T>(API_BASE + path, { params }), path);
  }
  post<T>(path: string, body: unknown = {}): Promise<T> {
    return this.run(this.http.post<T>(API_BASE + path, body), path);
  }
  put<T>(path: string, body: unknown): Promise<T> {
    return this.run(this.http.put<T>(API_BASE + path, body), path);
  }
  delete(path: string): Promise<void> {
    return this.run(this.http.delete<void>(API_BASE + path), path);
  }
}
