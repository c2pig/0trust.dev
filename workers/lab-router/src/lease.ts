import { sendSecurityEvent, type SecurityEnv } from './securitySignals.ts';

export const DEFAULT_LEASE_DURATION_MS = 600_000; // 10-minute hard cap
export const DEFAULT_MAX_CALLS_PER_LEASE = 25;
export const DEFAULT_MAX_CALLS_PER_DAY = 200;

export interface LeaseRecord {
  ownerToken: string;
  /** Random id for telemetry only (never the owner token). Absent on leases stored before this field existed. */
  leaseId?: string;
  /** Lab slug, kept so an alarm can label the lease.ended event. */
  lab?: string;
  acquiredAt: number;
  expiresAt: number;
  callsUsed: number;
  maxCalls: number;
}

export interface DailyQuotaRecord {
  utcDay: string;
  callsUsed: number;
  maxCalls: number;
}

export interface DurableObjectStorageLike {
  get<T = unknown>(key: string): Promise<T | undefined>;
  put<T = unknown>(key: string, value: T): Promise<void>;
  delete(key: string): Promise<boolean | void>;
  setAlarm?(scheduledTime: number | Date): Promise<void>;
  deleteAlarm?(): Promise<void>;
}

export interface DurableObjectStateLike {
  storage: DurableObjectStorageLike;
}

export interface DurableObjectStubLike {
  fetch(input: string | Request, init?: RequestInit): Promise<Response>;
}

export interface DurableObjectNamespaceLike {
  idFromName(name: string): unknown;
  get(id: unknown): DurableObjectStubLike;
}

export function getLeaseCookieName(labSlug: string): string {
  return `lab_lease_${labSlug.replace(/[^a-z0-9_-]/gi, '_')}`;
}

export function extractCookieValue(cookieHeader: string | null, name: string): string | null {
  if (!cookieHeader) return null;
  const pairs = cookieHeader.split(';');
  for (const pair of pairs) {
    const idx = pair.indexOf('=');
    if (idx === -1) continue;
    const key = pair.slice(0, idx).trim();
    if (key === name) {
      return pair.slice(idx + 1).trim() || null;
    }
  }
  return null;
}

export function buildLeaseCookieHeader(
  labSlug: string,
  token: string,
  maxAgeSeconds: number
): string {
  const cookieName = getLeaseCookieName(labSlug);
  return `${cookieName}=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${Math.max(0, Math.floor(maxAgeSeconds))}`;
}

export function parseLeaseGatedLabs(raw?: string): Set<string> {
  if (!raw?.trim()) return new Set();
  return new Set(
    raw
      .split(',')
      .map((item) => item.trim().toLowerCase())
      .filter(Boolean)
  );
}

function currentUtcDay(nowMs: number): string {
  return new Date(nowMs).toISOString().slice(0, 10);
}

function generateLeaseToken(): string {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function generateLeaseId(): string {
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export async function constantTimeEqual(a: string, b: string): Promise<boolean> {
  if (!a || !b) {
    return false;
  }
  const encoder = new TextEncoder();
  const [aDigest, bDigest] = await Promise.all([
    crypto.subtle.digest('SHA-256', encoder.encode(a)),
    crypto.subtle.digest('SHA-256', encoder.encode(b))
  ]);
  const aBytes = new Uint8Array(aDigest);
  const bBytes = new Uint8Array(bDigest);
  let diff = 0;
  for (let i = 0; i < aBytes.length; i += 1) {
    diff |= aBytes[i] ^ bBytes[i];
  }
  return diff === 0;
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store'
    }
  });
}

export class LabLeaseDO {
  private readonly state: DurableObjectStateLike;
  private readonly env: SecurityEnv;

  constructor(state: DurableObjectStateLike, env: SecurityEnv = {}) {
    this.state = state;
    this.env = env;
  }

  /**
   * Anonymous visit length for Grafana: lease id, seconds held, calls used and why it ended (released or expired).
   * No token, cookie, name, email or client IP. Awaited so it also works inside an alarm. Never throws.
   */
  private async reportLeaseEnd(lease: LeaseRecord, reason: 'released' | 'expired', endedAtMs: number): Promise<void> {
    const heldMs = Math.max(0, Math.min(endedAtMs, lease.expiresAt) - lease.acquiredAt);
    await sendSecurityEvent(this.env, {
      name: 'lease.ended',
      outcome: reason,
      severity: 'info',
      lab: lease.lab,
      attrs: {
        'lease.id': lease.leaseId,
        'lease.duration_s': Math.round(heldMs / 1000),
        'lease.limit_s': Math.round((lease.expiresAt - lease.acquiredAt) / 1000),
        'lease.calls_used': lease.callsUsed
      }
    });
  }

  private async loadActiveLease(nowMs: number): Promise<LeaseRecord | null> {
    const lease = await this.state.storage.get<LeaseRecord>('lease');
    if (!lease) return null;
    if (lease.expiresAt <= nowMs) {
      await this.state.storage.delete('lease');
      await this.reportLeaseEnd(lease, 'expired', nowMs);
      return null;
    }
    return lease;
  }

  private async loadDailyQuota(nowMs: number, maxPerDay: number): Promise<DailyQuotaRecord> {
    const today = currentUtcDay(nowMs);
    const stored = await this.state.storage.get<DailyQuotaRecord>('daily_quota');
    if (stored && stored.utcDay === today) {
      return { ...stored, maxCalls: maxPerDay };
    }
    return {
      utcDay: today,
      callsUsed: 0,
      maxCalls: maxPerDay
    };
  }

  async alarm(): Promise<void> {
    const nowMs = Date.now();
    const lease = await this.state.storage.get<LeaseRecord>('lease');
    if (lease && lease.expiresAt <= nowMs) {
      await this.state.storage.delete('lease');
      await this.reportLeaseEnd(lease, 'expired', nowMs);
    }
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    const nowMs = Date.now();
    const maxPerLease = Number(url.searchParams.get('maxPerLease')) || DEFAULT_MAX_CALLS_PER_LEASE;
    const maxPerDay = Number(url.searchParams.get('maxPerDay')) || DEFAULT_MAX_CALLS_PER_DAY;
    const durationMs = Number(url.searchParams.get('durationMs')) || DEFAULT_LEASE_DURATION_MS;

    if (url.pathname === '/status' && request.method === 'GET') {
      const token = request.headers.get('X-Lease-Token');
      const lease = await this.loadActiveLease(nowMs);
      const daily = await this.loadDailyQuota(nowMs, maxPerDay);
      const dailyRemaining = Math.max(0, daily.maxCalls - daily.callsUsed);

      if (!lease) {
        return json({
          state: 'available',
          isOwner: false,
          expiresAt: null,
          retryAfterSec: 0,
          remainingCalls: maxPerLease,
          dailyRemaining
        });
      }

      const isOwner = Boolean(token && (await constantTimeEqual(token, lease.ownerToken)));
      const retryAfterSec = Math.max(1, Math.ceil((lease.expiresAt - nowMs) / 1000));
      return json({
        state: isOwner ? 'active' : 'occupied',
        isOwner,
        expiresAt: lease.expiresAt,
        retryAfterSec,
        remainingCalls: Math.max(0, lease.maxCalls - lease.callsUsed),
        dailyRemaining
      });
    }

    if (url.pathname === '/acquire' && request.method === 'POST') {
      const existing = await this.loadActiveLease(nowMs);
      const daily = await this.loadDailyQuota(nowMs, maxPerDay);
      const dailyRemaining = Math.max(0, daily.maxCalls - daily.callsUsed);

      if (dailyRemaining <= 0) {
        return json(
          {
            error: 'DAILY_QUOTA_EXCEEDED',
            message: 'Daily live lab quota reached. Please try again after 00:00 UTC.',
            dailyRemaining: 0
          },
          429
        );
      }

      if (existing) {
        const retryAfterSec = Math.max(1, Math.ceil((existing.expiresAt - nowMs) / 1000));
        return json(
          {
            error: 'LEASE_OCCUPIED',
            message: `Lab bench is currently in use. Available in ${retryAfterSec}s.`,
            expiresAt: existing.expiresAt,
            retryAfterSec
          },
          423
        );
      }

      const lease: LeaseRecord = {
        ownerToken: generateLeaseToken(),
        leaseId: generateLeaseId(),
        lab: (url.searchParams.get('lab') || '').replace(/[^a-z0-9-]/gi, '').slice(0, 64) || undefined,
        acquiredAt: nowMs,
        expiresAt: nowMs + durationMs,
        callsUsed: 0,
        maxCalls: maxPerLease
      };

      await this.state.storage.put('lease', lease);
      if (typeof this.state.storage.setAlarm === 'function') {
        await this.state.storage.setAlarm(lease.expiresAt);
      }

      return json({
        state: 'active',
        ownerToken: lease.ownerToken,
        leaseId: lease.leaseId,
        expiresAt: lease.expiresAt,
        durationSec: Math.ceil(durationMs / 1000),
        remainingCalls: lease.maxCalls,
        dailyRemaining
      });
    }

    if (url.pathname === '/consume' && request.method === 'POST') {
      const token = request.headers.get('X-Lease-Token');
      const lease = await this.loadActiveLease(nowMs);
      if (!lease || !token || !(await constantTimeEqual(token, lease.ownerToken))) {
        const retryAfterSec = lease ? Math.max(1, Math.ceil((lease.expiresAt - nowMs) / 1000)) : 0;
        return json(
          {
            error: lease ? 'LEASE_OCCUPIED' : 'LEASE_REQUIRED',
            message: lease
              ? `Lab bench is held by another session. Available in ${retryAfterSec}s.`
              : 'Start a 10-minute lab session to access this live lab API.',
            retryAfterSec
          },
          423
        );
      }

      const daily = await this.loadDailyQuota(nowMs, maxPerDay);
      if (daily.callsUsed >= daily.maxCalls) {
        return json(
          {
            error: 'DAILY_QUOTA_EXCEEDED',
            message: 'Daily live lab quota reached. Please try again after 00:00 UTC.',
            dailyRemaining: 0
          },
          429
        );
      }

      if (lease.callsUsed >= lease.maxCalls) {
        return json(
          {
            error: 'LEASE_QUOTA_EXCEEDED',
            message: 'Per-session API call limit reached for this 10-minute lease.',
            remainingCalls: 0
          },
          429
        );
      }

      lease.callsUsed += 1;
      daily.callsUsed += 1;
      await this.state.storage.put('lease', lease);
      await this.state.storage.put('daily_quota', daily);

      return json({
        allowed: true,
        remainingCalls: Math.max(0, lease.maxCalls - lease.callsUsed),
        dailyRemaining: Math.max(0, daily.maxCalls - daily.callsUsed),
        expiresAt: lease.expiresAt,
        leaseId: lease.leaseId
      });
    }

    if (url.pathname === '/release' && request.method === 'POST') {
      const token = request.headers.get('X-Lease-Token');
      const lease = await this.loadActiveLease(nowMs);
      if (lease && token && (await constantTimeEqual(token, lease.ownerToken))) {
        await this.state.storage.delete('lease');
        if (typeof this.state.storage.deleteAlarm === 'function') {
          await this.state.storage.deleteAlarm();
        }
        await this.reportLeaseEnd(lease, 'released', nowMs);
        return json({ released: true, state: 'available' });
      }
      return json({ released: false, state: lease ? 'occupied' : 'available' });
    }

    return json({ error: 'NOT_FOUND' }, 404);
  }
}
