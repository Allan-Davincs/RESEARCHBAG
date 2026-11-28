import { supabase } from './supabase';

const base = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001/api/v1';

export class ApiError extends Error {
  constructor(message: string, public status: number) { super(message); }
}

export async function api<T>(path: string, options: RequestInit = {}, protectedRoute = false): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body) headers.set('Content-Type', 'application/json');
  const auth = protectedRoute ? supabase() : null;
  if (protectedRoute) {
    if (!auth) throw new ApiError('Configure Supabase in .env.local to use the workspace.', 0);
    const { data, error } = await auth.auth.getSession();
    if (error || !data.session) throw new ApiError('Sign in to continue.', 401);
    headers.set('Authorization', `Bearer ${data.session.access_token}`);
  }
  let response: Response;
  try {
    const request = async () => fetch(`${base}${path}`, { ...options, headers, cache: 'no-store', signal: options.signal ?? AbortSignal.timeout(15000) });
    response = await request();
    if (response.status === 401 && auth) {
      const { data } = await auth.auth.refreshSession();
      if (data.session) {
        headers.set('Authorization', `Bearer ${data.session.access_token}`);
        response = await request();
      }
      if (response.status === 401) {
        const next = typeof window === 'undefined' ? '/workspace' : window.location.pathname + window.location.search;
        if (typeof window !== 'undefined') window.location.assign('/signin?next=' + encodeURIComponent(next));
      }
    }
  } catch (error) {
    if (error instanceof Error && error.name === 'TimeoutError') throw new ApiError('The request timed out. Check your connection and try again.', 0);
    throw new ApiError('The ResearchBag server is unavailable. Check your connection and try again.', 0);
  }
  if (!response.ok) {
    const detail = await response.json().catch(() => null);
    const message = Array.isArray(detail?.message) ? detail.message.join(', ') : detail?.message;
    throw new ApiError(message || `Request failed (${response.status}).`, response.status);
  }
  return response.json() as Promise<T>;
}
