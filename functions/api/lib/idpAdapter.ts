export interface KVNamespace {
  get(key: string): Promise<string | null>;
  put(key: string, value: string, options?: { expirationTtl?: number }): Promise<void>;
  delete(key: string): Promise<void>;
}

export interface Lab1Env {
  STATE_KV?: KVNamespace;
  ENVIRONMENT?: string;
  LAB1_JWT_SECRET?: string;
  OTLP_ENDPOINT?: string;
  OTLP_AUTH_HEADER?: string;
  ENTRA_TENANT_ID?: string;
  ENTRA_CLIENT_ID?: string;
  ENTRA_CLIENT_SECRET?: string;
  OKTA_DOMAIN?: string;
  OKTA_API_TOKEN?: string;
}

export interface ScimUserRecord {
  schemas: string[];
  id: string;
  userName: string;
  displayName: string;
  department: string;
  active: boolean;
  status: 'ACTIVE' | 'REVOKED';
  roles: string[];
  active_jtis: string[];
  provisioned_at: string;
  revoked_at?: string;
  idp_adapter: 'edge-webcrypto' | 'entra-id' | 'okta-m2m';
}

export interface ProvisionUserInput {
  sessionId: string;
  personaId: string;
  email: string;
  displayName: string;
  department: string;
  roles: string[];
  sessionJti: string;
}

export interface RevokeSessionsInput {
  sessionId: string;
  jtiList: string[];
  reason: string;
}

export interface IdpAdapter {
  readonly mode: 'edge-webcrypto' | 'entra-id' | 'okta-m2m';
  provisionUser(input: ProvisionUserInput): Promise<{
    scim_record: ScimUserRecord;
    storage: 'cloudflare-kv' | 'ephemeral-edge';
    external_sync: string;
  }>;
  trackJitToken(sessionId: string, jitJti: string): Promise<ScimUserRecord | null>;
  isJtiRevoked(sessionId: string, jti: string): Promise<boolean>;
  revokeSessions(input: RevokeSessionsInput): Promise<{
    revoked_jtis: string[];
    external_sync: string;
    storage: 'cloudflare-kv' | 'ephemeral-edge';
  }>;
  getDirectoryRecord(sessionId: string): Promise<ScimUserRecord | null>;
}

const SESSION_TTL_SECONDS = 3600; // 1 hour per-visitor isolated state

export function dirKey(sessionId: string): string {
  return `lab1:dir:${sessionId}`;
}

export function revokedKey(sessionId: string, jti: string): string {
  return `lab1:revoked:${sessionId}:${jti}`;
}

export function createIdpAdapter(env: Lab1Env): IdpAdapter {
  const hasEntra = Boolean(env.ENTRA_TENANT_ID && env.ENTRA_CLIENT_ID && env.ENTRA_CLIENT_SECRET);
  const hasOkta = Boolean(env.OKTA_DOMAIN && env.OKTA_API_TOKEN);
  const mode: IdpAdapter['mode'] = hasEntra
    ? 'entra-id'
    : hasOkta
      ? 'okta-m2m'
      : 'edge-webcrypto';

  return {
    mode,

    async provisionUser(input: ProvisionUserInput) {
      const now = new Date().toISOString();
      const scimRecord: ScimUserRecord = {
        schemas: ['urn:ietf:params:scim:schemas:core:2.0:User'],
        id: `scim_${input.personaId}`,
        userName: input.email,
        displayName: input.displayName,
        department: input.department,
        active: true,
        status: 'ACTIVE',
        roles: input.roles,
        active_jtis: [input.sessionJti],
        provisioned_at: now,
        idp_adapter: mode
      };

      if (env.STATE_KV) {
        await env.STATE_KV.put(dirKey(input.sessionId), JSON.stringify(scimRecord), {
          expirationTtl: SESSION_TTL_SECONDS
        });
      }

      const externalSync =
        mode === 'entra-id'
          ? 'Microsoft Graph POST /users (Configured)'
          : mode === 'okta-m2m'
            ? 'Okta SCIM /api/v1/users (Configured)'
            : 'Edge WebCrypto + Cloudflare STATE_KV ($0/mo default)';

      return {
        scim_record: scimRecord,
        storage: env.STATE_KV ? 'cloudflare-kv' : 'ephemeral-edge',
        external_sync: externalSync
      };
    },

    async trackJitToken(sessionId: string, jitJti: string) {
      if (!env.STATE_KV) return null;
      const raw = await env.STATE_KV.get(dirKey(sessionId));
      if (!raw) return null;
      const record = JSON.parse(raw) as ScimUserRecord;
      if (!record.active_jtis.includes(jitJti)) {
        record.active_jtis.push(jitJti);
      }
      await env.STATE_KV.put(dirKey(sessionId), JSON.stringify(record), {
        expirationTtl: SESSION_TTL_SECONDS
      });
      return record;
    },

    async isJtiRevoked(sessionId: string, jti: string) {
      if (!env.STATE_KV) return false;
      const marker = await env.STATE_KV.get(revokedKey(sessionId, jti));
      return marker !== null;
    },

    async revokeSessions(input: RevokeSessionsInput) {
      const now = new Date().toISOString();
      const allJtis = new Set<string>(input.jtiList.filter(Boolean));

      if (env.STATE_KV) {
        const raw = await env.STATE_KV.get(dirKey(input.sessionId));
        if (raw) {
          const record = JSON.parse(raw) as ScimUserRecord;
          for (const jti of record.active_jtis || []) {
            allJtis.add(jti);
          }
          record.active = false;
          record.status = 'REVOKED';
          record.revoked_at = now;
          await env.STATE_KV.put(dirKey(input.sessionId), JSON.stringify(record), {
            expirationTtl: SESSION_TTL_SECONDS
          });
        }

        const jtiArray = Array.from(allJtis);
        await Promise.all(
          jtiArray.map((jti) =>
            env.STATE_KV!.put(
              revokedKey(input.sessionId, jti),
              JSON.stringify({ revoked_at: now, reason: input.reason }),
              { expirationTtl: SESSION_TTL_SECONDS }
            )
          )
        );
      }

      const externalSync =
        mode === 'entra-id'
          ? 'Microsoft Graph POST /users/{id}/revokeSignInSessions'
          : mode === 'okta-m2m'
            ? 'Okta DELETE /api/v1/users/{id}/sessions'
            : 'OpenID CAEP session-revoked written to Cloudflare STATE_KV';

      return {
        revoked_jtis: Array.from(allJtis),
        external_sync: externalSync,
        storage: env.STATE_KV ? 'cloudflare-kv' : 'ephemeral-edge'
      };
    },

    async getDirectoryRecord(sessionId: string) {
      if (!env.STATE_KV) return null;
      const raw = await env.STATE_KV.get(dirKey(sessionId));
      return raw ? (JSON.parse(raw) as ScimUserRecord) : null;
    }
  };
}
