import { useEffect, useState } from 'react';
import type { VerifiedUserPayload, VerifiedUserState } from './types.js';

export interface FetchVerifiedUserOptions {
  endpoint?: string;
  fallbackEndpoint?: string | null;
  fetchImpl?: typeof fetch;
}

export interface UseVerifiedUserOptions extends FetchVerifiedUserOptions {
  enabled?: boolean;
  initialName?: string | null;
  initialEmail?: string | null;
}

async function queryAuthEndpoint(
  url: string,
  fetchFn: typeof fetch
): Promise<{ status: number; payload: VerifiedUserPayload | null }> {
  try {
    const res = await fetchFn(url, {
      method: 'GET',
      credentials: 'include',
      cache: 'no-store'
    });
    const contentType = res.headers.get('Content-Type') || '';
    if (!res.ok || !contentType.includes('application/json')) {
      return { status: res.status, payload: null };
    }
    const raw = (await res.json()) as {
      authenticated?: unknown;
      name?: unknown;
      email?: unknown;
    };
    const authenticated = raw?.authenticated === true;
    const name =
      authenticated && typeof raw.name === 'string' && raw.name.trim()
        ? raw.name.trim()
        : null;
    const email =
      authenticated && typeof raw.email === 'string' && raw.email.trim()
        ? raw.email.trim()
        : null;
    return {
      status: res.status,
      payload: {
        authenticated: Boolean(authenticated && (name || email)),
        name,
        email
      }
    };
  } catch {
    return { status: 0, payload: null };
  }
}

export async function fetchVerifiedUser(
  options: FetchVerifiedUserOptions = {}
): Promise<VerifiedUserPayload> {
  const fetchFn = options.fetchImpl ?? globalThis.fetch;
  if (typeof fetchFn !== 'function') {
    return { authenticated: false, name: null, email: null };
  }

  const primaryEndpoint = options.endpoint ?? '/api/auth/me';
  const fallbackEndpoint =
    options.fallbackEndpoint === undefined ? '/api/campus/me' : options.fallbackEndpoint;

  const primary = await queryAuthEndpoint(primaryEndpoint, fetchFn);
  if (primary.payload !== null) {
    return primary.payload;
  }

  if (fallbackEndpoint && fallbackEndpoint !== primaryEndpoint && primary.status === 404) {
    const fallback = await queryAuthEndpoint(fallbackEndpoint, fetchFn);
    if (fallback.payload !== null) {
      return fallback.payload;
    }
  }

  return { authenticated: false, name: null, email: null };
}

export function useVerifiedUser(
  options: UseVerifiedUserOptions = {}
): VerifiedUserState {
  const {
    enabled = true,
    initialName,
    initialEmail = null,
    endpoint,
    fallbackEndpoint,
    fetchImpl
  } = options;

  const hasExplicitName = initialName !== undefined;
  const [state, setState] = useState<VerifiedUserState>(() => ({
    loading: enabled && !hasExplicitName,
    authenticated: Boolean(initialName),
    name: initialName ?? null,
    email: initialEmail
  }));

  useEffect(() => {
    if (hasExplicitName) {
      setState({
        loading: false,
        authenticated: Boolean(initialName),
        name: initialName ?? null,
        email: initialEmail
      });
      return;
    }

    if (!enabled) {
      setState((prev) => ({ ...prev, loading: false }));
      return;
    }

    let cancelled = false;
    setState((prev) => ({ ...prev, loading: true }));

    void fetchVerifiedUser({ endpoint, fallbackEndpoint, fetchImpl }).then((payload) => {
      if (!cancelled) {
        setState({ loading: false, ...payload });
      }
    });

    return () => {
      cancelled = true;
    };
  }, [enabled, hasExplicitName, initialName, initialEmail, endpoint, fallbackEndpoint, fetchImpl]);

  return state;
}
