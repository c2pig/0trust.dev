export const TURNSTILE_SITEVERIFY_URL =
  'https://challenges.cloudflare.com/turnstile/v0/siteverify';

export interface TurnstileSiteverifyResponse {
  success: boolean;
  challenge_ts?: string;
  hostname?: string;
  action?: string;
  cdata?: string;
  'error-codes'?: string[];
}

export interface TurnstileVerifyResult {
  ok: boolean;
  errorCode?: string;
  errorCodes?: string[];
  hostname?: string;
}

export async function verifyTurnstileToken(params: {
  secretKey?: string;
  token?: string | null;
  remoteIp?: string | null;
  expectedAction?: string;
  expectedHostname?: string;
  fetchImpl?: typeof fetch;
}): Promise<TurnstileVerifyResult> {
  const secret = params.secretKey?.trim();
  if (!secret) {
    return {
      ok: false,
      errorCode: 'TURNSTILE_SECRET_NOT_CONFIGURED'
    };
  }

  const token = params.token?.trim();
  if (!token || token.length > 2048) {
    return {
      ok: false,
      errorCode: 'TURNSTILE_TOKEN_MISSING'
    };
  }

  const form = new URLSearchParams();
  form.set('secret', secret);
  form.set('response', token);
  if (params.remoteIp?.trim()) {
    form.set('remoteip', params.remoteIp.trim());
  }
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    form.set('idempotency_key', crypto.randomUUID());
  }

  const fetchFn = params.fetchImpl ?? fetch;
  try {
    const res = await fetchFn(TURNSTILE_SITEVERIFY_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      body: form.toString()
    });

    if (!res.ok) {
      return {
        ok: false,
        errorCode: 'TURNSTILE_UPSTREAM_ERROR'
      };
    }

    const data = (await res.json()) as TurnstileSiteverifyResponse;
    if (!data.success) {
      return {
        ok: false,
        errorCode: 'TURNSTILE_VERIFICATION_FAILED',
        errorCodes: Array.isArray(data['error-codes']) ? data['error-codes'] : []
      };
    }

    if (
      params.expectedHostname &&
      (!data.hostname ||
        data.hostname.toLowerCase() !== params.expectedHostname.toLowerCase())
    ) {
      return {
        ok: false,
        errorCode: 'TURNSTILE_HOSTNAME_MISMATCH',
        hostname: data.hostname
      };
    }

    if (
      params.expectedAction &&
      (!data.action || data.action !== params.expectedAction)
    ) {
      return {
        ok: false,
        errorCode: 'TURNSTILE_ACTION_MISMATCH'
      };
    }

    return {
      ok: true,
      hostname: data.hostname
    };
  } catch {
    return {
      ok: false,
      errorCode: 'TURNSTILE_NETWORK_ERROR'
    };
  }
}
