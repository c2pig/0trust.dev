# 0trust.dev Architecture Diagrams

This document is kept automatically synchronized with `src/`, `functions/`, `workers/`, `infra/`, and `.github/workflows/`.

---

## 1. Web Application & UX Flow (`0trust.dev`)

Clean light-mode portfolio hub leading into title-only adaptive labs governed by [`docs/EXPERIENCE_BLUEPRINT.md`](EXPERIENCE_BLUEPRINT.md) (4 Adaptive Learning Archetypes + Sticky Bottom X-Ray Telemetry Drawer).

```mermaid
flowchart LR
    subgraph Hub ["Master Portfolio Hub (c2pig/0trust.dev — HomePage + LabDirectoryPage + labManifest.ts SSoT)"]
        Hero["Home: Zero Trust Interactive Labs (4 Learning Tracks)"]
        Labs["Security Operations Lab Directory (lab.0trust.dev · LabTopologyMap SVG + JIT Access Enrollment)"]
        Agentic["Controlled AI Financial Actions (lab.0trust.dev/agentic-transaction)"]
        Workforce["Workforce Identity Lifecycle (lab.0trust.dev/workforce-journey)"]
        SecopsRes["AI Supply Chain & Runtime Kill Switch (lab.0trust.dev/secops-resilience)"]
        DevSecOps["DevSecOps & Supply-Chain Gatekeeper (lab.0trust.dev/devsecops-gatekeeper)"]
        Sase["Zero-Trust SASE & Browser-to-Origin Tunnel (lab.0trust.dev/sase-tunnel)"]
        Soar["Live SecOps Detection & Automated SOAR (lab.0trust.dev/secops-soar)"]
        DataByok["Data Classification, Masking & BYOK Crypto-Shredding (lab.0trust.dev/data-byok)"]
        Grc["Continuous Compliance & BNM RMiT / ISO 27001 Mapper (lab.0trust.dev/grc-compliance)"]
        Resilience["Chaos & Cyber Resilience Tabletop Simulator (lab.0trust.dev/resilience-tabletop)"]
    end

    subgraph Lab ["Model 1 Standalone Lab Repos (c2pig/0trust-lab-* consuming @c2pig/lab-{contracts,shell,runtime})"]
        Header["Title-Only Header + Canonical RoleSwitcherBar (bar | dropdown) / War Room / POE"]
        Canvas["Adaptive Workplace Canvas (Archetypes A–D · Normal Document Scroll)"]
        Telemetry["Sticky Bottom X-Ray Telemetry Drawer (Audit Feed + Live Decoded Proof)"]
    end

    Hero -->|"Open Lab"| Header
    Agentic --> Header
    Workforce --> Header
    SecopsRes --> Header
    DevSecOps --> Header
    Sase --> Header
    Soar --> Header
    DataByok --> Header
    Grc --> Header
    Resilience --> Header
    Header --> Canvas
    Canvas -.-> Telemetry
    Header -->|"Back to Portfolio"| Hero
```

---

## 2. Hosting, Edge State & CI/CD Architecture

```mermaid
flowchart TD
    Dev["Developer / Agent PR"] -->|"Pull Request"| Check["diagram-check.yml & ci.yml (PR Drift, Multi-Target Typecheck, Tests, Build, Manifests, TF Fmt & Validate)"]
    Dev -->|"Merge to main"| Deploy["deploy.yml (npm test + Vite Build + Wrangler Direct Upload)"]
    RouterPR["Router / Manifest / Telemetry Changes (workers/lab-router/, labManifest.ts, _telemetry.ts)"] -->|"Push to main"| DeployRouter["deploy-router.yml (Typecheck + npm test + Wrangler Worker Deploy)"]
    InfraPR["Terraform Changes (infra/terraform/ · GCS backend gs://0trust-dev-tfstate, prefix hub/0trust-dev)"] -->|"PR Validate / Dispatch Plan & Apply"| TF["terraform.yml (TF 1.11.4 · Keyless WIF OIDC sa-tf-0trust-dev · environment: production · Cloudflare v5)"]
    Cron["Sunday 00:00 UTC Cron"] -->|"POST /api/admin/reset"| ResetWF["weekly-reset.yml (Sanitized Status Check)"]
    CleanupCron["Hourly Cron (0 * * * *) · managed-infrastructure"] -->|"workers/jit-access-cleanup"| CleanupWorker["0trust-jit-access-cleanup Worker<br/>Deprovisions >12h Security Pass (CF Access / Okta / Entra Graph)"]

    subgraph Cloudflare ["Cloudflare Edge (Master Hub + lab.0trust.dev / old-lab.0trust.dev Router Worker + Static SPAs)"]
        DNS["Cloudflare DNS (0trust.dev, www, lab, old-lab)"]
        Router["Router Worker: 0trust-lab-router (workers/lab-router/)<br/>Derives routes from LIVE_LAB_MANIFESTS (apiPrefix, including visibility: private) + WORKBENCH_ROUTES derived from WORKBENCH_CATALOG (/<id>, /api/<id>, CLOUD_RUN_ORIGIN_<ID>: /agentic-ai, /workforce-identity, /devsecops-supply-chain, /sase-data-secops, /agent-federated-identity)<br/>Hostnames and route sets come from src/contracts/hosts.ts (old-lab.0trust.dev serves the nine legacy labs; lab.0trust.dev serves the workbenches)<br/>Proxies / &amp; /assets/* on lab.0trust.dev &amp; old-lab.0trust.dev to HUB_ORIGIN; splits static SPA -> *.pages.dev &amp; /api/* -> *.run.app<br/>Canonical routing: /api/<slug>/* & /<slug>/api/* (legacy /api/state, /api/resilience/*, /api/campus/me contracted in Wave 7)<br/>Verifies Cf-Access-Jwt-Assertion via Cloudflare JWKS + exposes GET /api/auth/me (name, email, pass expiry) and GET /api/auth/login (302 to the hub after Access sign-in) (strips spoofed identity headers & injects X-Verified-User-*)<br/>Cloudflare Turnstile siteverify + SQLite Durable Object LabLeaseDO (5m hard-cap single-session lock + per-lease/daily quota)<br/>Injects X-Forwarded-Host, X-Forwarded-Proto: https, and short-lived ES256 X-Lab-Router-Token (aud=slug, exp<=60s, verified via GET /.well-known/router-jwks.json; falls back to X-Lab-Router-Secret only when LAB_ROUTER_SIGNING_KEY is unset)<br/>2-hop W3C traceparent + waitUntil OTLP /v1/traces & /v1/logs (0trust-lab-router); a client span (peer.service = the lab's OTEL service.name, zerotrust-lab-&lt;slug&gt; except devsecops-supply-chain → zerotrust-lab-devsecops and agent-federated-identity → zerotrust-lab-agent-p2p) wraps the upstream fetch and its span id is forwarded as the lab's parent (also in x-0trust-traceparent, because Cloud Run rewrites traceparent; lab-runtime 0.4.1 reads that header first, and from 0.4.2 tracedFetch to internal services sets it too; 0.4.3 adds withModuleSync for synchronous module spans); Tempo's service graph draws router → lab edges from the peer name, so it must match the lab's real service.name"]
        Pages["Master Hub Pages (c2pig/0trust.dev: 0trust.dev HomePage (department carousel) + old-lab.0trust.dev LabDirectoryPage + lab.0trust.dev/ WorkbenchHubPage (track shelves))"]
        MW["Portable Middleware: functions/api/_middleware.ts + _telemetry.ts (W3C traceparent + Non-JWT/JWT/PEM/Secret Redactor + OTLP /v1/traces & /v1/logs)"]
        LabPages["9 Lab Static SPAs (0trust-lab-*.pages.dev · Locked to Router Service Token)<br/>workforce-journey · agentic-transaction · secops-resilience · devsecops-gatekeeper<br/>sase-tunnel · secops-soar · data-byok · grc-compliance · resilience-tabletop"]
        FnReset["Master Hub Function: /api/admin/reset (WebCrypto Firestore REST + legacy STATE_KV dual-write)"]
        KV["Shared Workers KV (c2pig/managed-infrastructure STATE_KV · Hub & Legacy Fallback)"]
    end

    subgraph GCP ["GCP Serverless Lab Backends (@c2pig/lab-runtime -> server/{app,index,routes/*}.ts + BuildKit Dockerfile)"]
        CloudRun["Cloud Run Lab APIs (*.run.app · Node 22 Hono · min_instance_count=0)<br/>Routes: /api/workforce-journey/* .. /api/grc-compliance/*, /api/resilience-tabletop/*, /api/agentic-transaction/state<br/>Enforces X-Lab-Router-Token ES256 JWKS verification via @c2pig/lab-runtime (with transition x-lab-router-secret fallback) & trusted X-Forwarded-Host"]
        Firestore["Firestore Native (c2pig/managed-infrastructure · kv_state · expireAt TTL)<br/>Per-session state, canonical hub reset baseline & synchronous TTL expiry check"]
    end

    subgraph Observability ["Grafana Cloud Observability (Tempo Traces + Loki Logs · $0/mo)"]
        Grafana["Grafana Cloud OTLP Gateway (/v1/traces + /v1/logs) · Service topology dashboard (Tempo service graph + collector sign-in layer)"]
    end

    Deploy --> Pages
    DeployRouter --> Router
    TF --> DNS
    TF --> Pages
    DNS --> Pages
    DNS --> Router
    Router -->|"Static SPA: /<slug>/* & /<slug>/assets/*"| LabPages
    Router -->|"API (when CLOUD_RUN_ORIGIN_* set): /api/<lab>/*, /<slug>/api/*"| CloudRun
    Router -.->|"API fallback (when CLOUD_RUN_ORIGIN_* unset)"| LabPages
    Router -.->|"waitUntil OTLP /v1/traces & /v1/logs"| Grafana
    Pages --> MW
    MW --> FnReset
    MW -.->|"waitUntil OTLP /v1/traces & /v1/logs"| Grafana
    LabPages <-->|"Legacy fallback"| KV
    CloudRun <--> Firestore
    CloudRun -.->|"OTLP /v1/traces & /v1/logs (zerotrust-lab-*)"| Grafana
    FnReset -->|"WebCrypto RS256 REST PATCH (hub:playground:v1:*)"| Firestore
    FnReset -.->|"Legacy dual-write"| KV
    ResetWF --> FnReset
```

> **Canonical Shell, `@c2pig/*` Packages & Reusable Workflows (Waves 4–7):** `0trust.dev` publishes `@c2pig/lab-contracts`, `@c2pig/lab-shell` (`packages/lab-shell/` — components, `ds/*`, `LabBriefModal`, `useVerifiedUser`, `tokens.css`/`shell.css`, `createLabViteConfig`), and `@c2pig/lab-runtime` (`packages/lab-runtime/` — `createBaseLabApp`, `StateStore` / `FirestoreStateStore` / `MemoryStateStore`, `resolvePublicOrigin`, `createLabMiddleware`, `_telemetry`, `getGcpAccessToken`, and `@c2pig/lab-runtime/testing`) to GitHub Packages (`https://npm.pkg.github.com`) via `.github/workflows/publish-packages.yml` (`pkg-v*` tags), alongside reusable lab workflows (`reusable-lab-ci.yml`, `reusable-lab-deploy.yml` using BuildKit `--secret id=npmrc` and reading the Cloudflare Pages deploy token from Secret Manager (`cloudflare-pages-deploy-token`) over GitHub OIDC (WIF, main only) with the repo `CLOUDFLARE_API_TOKEN` as a legacy fallback, `reusable-lab-tf.yml`, and `reusable-lab-diagram-check.yml`). All 9 `0trust-lab-*` repos consume `@c2pig/*` packages directly (Wave 5 completed); `scripts/sync-lab-shell.mjs` and `templates/lab-runtime/` have been retired. `LabManifest.visibility` (`'public' | 'private'`, defaulting to `'public'`) hides private labs from public catalog/directory UI while keeping `0trust-lab-router` routing active.
>
> **Hub & Lab Terraform Remote State & KV Single-Ownership:** The hub stack (`infra/terraform/`) stores remote state in GCS (`gs://0trust-dev-tfstate`, prefix `hub/0trust-dev`) and authenticates via keyless GCP Workload Identity Federation OIDC (`sa-tf-0trust-dev`) in `.github/workflows/terraform.yml` (Terraform `1.11.4`, with `apply` gated behind `environment: production` and no unguarded `destroy`). The shared `0trust-dev-state-kv` namespace is owned exclusively by `managed-infrastructure/stacks/global/cloudflare/platform` (`prevent_destroy = true`) and consumed here via `var.state_kv_namespace_id` (preview deployments do not bind production `STATE_KV` unless `preview_state_kv_namespace_id` is explicitly provided). All 9 standalone lab Terraform stacks similarly use `gs://0trust-dev-tfstate` (`prefix = "labs/<slug>"`). See the Operator Runbook in [`managed-infrastructure/docs/state-backends.md`](https://github.com/c2pig/managed-infrastructure/blob/main/docs/state-backends.md).
>
> **Turnstile & 10-Minute Single-Session Lease Gating (`LEASE_GATED_LABS = "all"`):** Active across all 9 standalone labs on `lab.0trust.dev`. Each lab wraps its root page in `<LabLeaseGuard>` (from `@c2pig/lab-shell`), which gates rendering while `status === null`, fails closed with a Retry card on non-localhost status errors, and computes countdowns from server-relative `retryAfterSec` / `durationSec` via `performance.now()`. `0trust-lab-router` enforces Cloudflare Turnstile `siteverify` (strict `expectedAction` + `expectedHostname` validation, `0x4AAAAAAGVF1oWC5CsFWn-J`) plus SQLite Durable Object (`LabLeaseDO`) single-session locking (`300s` hard cap, `25` calls/lease, `200` calls/UTC day) using constant-time owner token checks, fails closed (`503 SERVICE_UNAVAILABLE`) if `LAB_LEASE` is absent, strips `lab_lease_*` cookies before forwarding upstream with a 30s timeout (`502`/`504`, matching Cloud Run's request timeout so a cold start no longer shows a 504), and only clears `lab_lease_<slug>` on `/release` when `released: true`. Unauthenticated requests to `/api/:labSlug/*` fail closed with `423 LEASE_REQUIRED`. Single exception: a request whose verified Access JWT `common_name` equals `E2E_SERVICE_TOKEN_CLIENT_ID` (the automated E2E Access service token, provisioned in managed-infrastructure `edge-access`) skips the lease and quota so Playwright can run lab flows, including page loads (`/api/lease/<slug>/*` answers `enabled: false` for that verified identity, so no Turnstile screen); user JWTs and other service tokens are still gated.
>
> **Lab 1 Compatibility Note:** `/api/workforce-journey/request-jit` remains intact for backward compatibility alongside the 2-step `jit-submit` / `jit-decision` approval queue (`lab1:jit-req:<sid>:<reqId>`), backed by Firestore Native (`expireAt` TTL) on Cloud Run (with `STATE_KV` fallback while `CLOUD_RUN_ORIGIN_WORKFORCE_JOURNEY` is unset).
>
> **E2E session cookie bridge (`POST /api/auth/e2e-session`, `lab.0trust.dev` and `old-lab.0trust.dev`):** a real browser (Claude in Chrome, a Remote Control pane) cannot send Access service-token headers on page loads and Cloudflare blocks the Turnstile tick in automated browsers. The service-token identity already skips the lease and Turnstile (see above), so the bridge only lets a browser keep that identity. One POST carrying `CF-Access-Client-Id` / `CF-Access-Client-Secret` passes the Access edge, which injects `Cf-Access-Jwt-Assertion`; the router re-verifies that JWT (RS256 JWKS, `iss`, `aud`, `exp`) and returns it only if `common_name` equals `E2E_SERVICE_TOKEN_CLIENT_ID`, as `CF_Authorization` (`HttpOnly; Secure; SameSite=Lax`, `Max-Age` = min(JWT remaining, 1 h)). User JWTs, other service tokens, forged, expired, missing and cookie-only requests get `403` and no cookie; `DELETE` clears it. No new secret or signing key: the browser presents a JWT Access itself issued, verified by the same code path. Each issue is logged as `edge.e2e.bypass` (`e2e.surface=session_cookie`) and follows the `X-CI-Run-Id` tripwire. Leak limits: the token only works against this Access app, the cookie cannot outlive the JWT, humans keep Turnstile and the 10-minute lease, and revoking or rotating the service token (managed-infrastructure `edge-access`) ends all sessions. Browser recipes: [`docs/AGENT_BROWSER_TESTING.md`](AGENT_BROWSER_TESTING.md).

> **Dynamic Role Personalization & Contracted Canonical Routing (Waves 4 & 7):** `lab.0trust.dev/` proxies the `0trust.dev` hub SPA to render the Security Operations Lab directory directly (`0trust.dev/campus` has been removed). All 9 `lab.0trust.dev/<slug>` labs and `lab.0trust.dev/api/*` are gated at the edge by Cloudflare Access (`Okta temp-security-pass` 12h session, federated from Entra External ID). `0trust-lab-router` verifies `Cf-Access-Jwt-Assertion` / `CF_Authorization` (RS256 via `https://c2pig.cloudflareaccess.com/cdn-cgi/access/certs` JWKS, validating `iss`, `aud`, and `exp`, reading `payload.name` or `payload.custom?.name`) and exposes `GET /api/auth/me` (`Cache-Control: no-store`). On proxied upstream requests, it strips any client-supplied `X-Verified-User-*` and legacy `X-Campus-User-*` headers and injects only verified `X-Verified-User-*` claims; Wave 7 retired the legacy `/api/campus/me`, `/api/resilience/*`, and root `/api/state` router aliases so only canonical `/api/<slug>/*` and `/<slug>/api/*` routes are served. Raw `0trust-lab-*.pages.dev` origins are locked down behind Cloudflare Access requiring `0trust-lab-router`'s `CF-Access-Client-Id` / `CF-Access-Client-Secret` Service Token. `@c2pig/lab-shell` (`RoleSwitcherBar`) personalizes each lab's `primarySecuritySeatId` (`isAssignedSecurityRole: true`) as `{currentUserName} · {roleLabel} (You)` across all 9 labs while keeping all trigger/operator seats unlocked.
>
> **12-Hour Security Pass Lifecycle (Phase 4 · `c2pig/managed-infrastructure`):** `0trust-jit-access-cleanup` (`workers/jit-access-cleanup/`) runs hourly (`0 * * * *`) on Cloudflare Workers, reads Okta group `temp-security-pass` (`00g1amr4pg2XEj9MW698`), and deprovisions visitors older than `12h` across Cloudflare Access (`revoke_user` + `PATCH /access/seats`), Okta (`deactivate` + `DELETE`), and Entra External ID (`0trust-campus-cleanup` SP with `User.ReadWrite.All`, skipping directory admins).

---

## 3. Zoom-In Lab Architectures (Lab + `managed-infrastructure`)

| Lab Route | Status | Deep-Dive Architecture |
| :--- | :--- | :--- |
| **`lab.0trust.dev/workforce-journey`** | **Live (Lab 1 · 3-Seat Role-Play: Maya Lin, Marcus Chen, Priya Nair)** | [`docs/labs/workforce-journey.md`](labs/workforce-journey.md) · [`workforce_journey_blueprint_topdown.svg`](diagrams/workforce_journey_blueprint_topdown.svg) · [`workforce_journey_platform_capability_zoomin.svg`](diagrams/workforce_journey_platform_capability_zoomin.svg) |
| **`lab.0trust.dev/agentic-transaction`** | **Live (Lab 2 · 3-Seat Role-Play + POE Gate: Sarah Chen, Marcus Thorne, Elena Vance)** | [`docs/labs/agentic-transaction.md`](labs/agentic-transaction.md) |
| **`lab.0trust.dev/secops-resilience`** | **Live (Lab 3 · 3-Seat War Room + POE: Kieran Patel, Nadia Morales, Morgan Vance)** | [`docs/labs/secops-resilience.md`](labs/secops-resilience.md) · [`0trust-lab-secops-resilience/docs/ARCHITECTURE.md`](https://github.com/c2pig/0trust-lab-secops-resilience/blob/main/docs/ARCHITECTURE.md) |
| **`lab.0trust.dev/devsecops-gatekeeper`** | **Live (Lab 4 · 2-Seat POE + Patch: Jordan Lee, Sora Takahashi)** | [`docs/labs/devsecops-gatekeeper.md`](labs/devsecops-gatekeeper.md) · [`0trust-lab-devsecops-gatekeeper/docs/ARCHITECTURE.md`](https://github.com/c2pig/0trust-lab-devsecops-gatekeeper/blob/main/docs/ARCHITECTURE.md) |
| **`lab.0trust.dev/sase-tunnel`** | **Live (Lab 5 · 2-Seat POE + Patch: Samira Al-Mansoor, Carlos Mendez)** | [`docs/labs/sase-tunnel.md`](labs/sase-tunnel.md) · [`0trust-lab-sase-tunnel/docs/ARCHITECTURE.md`](https://github.com/c2pig/0trust-lab-sase-tunnel/blob/main/docs/ARCHITECTURE.md) |
| **`lab.0trust.dev/secops-soar`** | **Live (Lab 6 · 2-Seat Incident War Room: Tyler Brooks, Amina Diallo)** | [`docs/labs/secops-soar.md`](labs/secops-soar.md) · [`0trust-lab-secops-soar/docs/ARCHITECTURE.md`](https://github.com/c2pig/0trust-lab-secops-soar/blob/main/docs/ARCHITECTURE.md) |
| **`lab.0trust.dev/data-byok`** | **Live (Lab 7 · 3-Seat Role-Play: Mei-Ling Tan, Devon Park, Elena Rostova)** | [`docs/labs/data-byok.md`](labs/data-byok.md) · [`data_byok_architecture.svg`](diagrams/data_byok_architecture.svg) |
| **`lab.0trust.dev/grc-compliance`** | **Live (Lab 8 · 2-Seat Drift ↔ Auditor: Rohan Verma, Claire Dubois)** | [`docs/labs/grc-compliance.md`](labs/grc-compliance.md) · [`0trust-lab-grc-compliance/docs/ARCHITECTURE.md`](https://github.com/c2pig/0trust-lab-grc-compliance/blob/main/docs/ARCHITECTURE.md) |
| **`lab.0trust.dev/resilience-tabletop`** | **Live (Lab 9 · 2-Seat Incident War Room: Alex Rivera, Morgan Vance)** | [`docs/labs/resilience-tabletop.md`](labs/resilience-tabletop.md) · [`resilience_tabletop_architecture.svg`](diagrams/resilience_tabletop_architecture.svg) |
| **`lab.0trust.dev/`** | **Live (Departments hub · public page, Cloudflare Access on the workbenches)** | [`docs/RETHINK_BLUEPRINT.md`](RETHINK_BLUEPRINT.md) · [`src/pages/WorkbenchHubPage.tsx`](../src/pages/WorkbenchHubPage.tsx) |
| **`lab.0trust.dev/agentic-ai`** | **Live (Agentic AI Workbench · Parallel Rollout · Adaptive Split-View: FinCore AI Agent ↔ MCP Security Gateway)** | [`docs/RETHINK_BLUEPRINT.md`](RETHINK_BLUEPRINT.md) · [`docs/AGENTIC_AI_SECURITY.md`](AGENTIC_AI_SECURITY.md) · [`0trust-agentic-ai-security/docs/ARCHITECTURE.md`](https://github.com/c2pig/0trust-agentic-ai-security/blob/main/docs/ARCHITECTURE.md) |
| **`lab.0trust.dev/workforce-identity`** | **Live (Workforce Identity Workbench · Parallel Rollout · Adaptive Split-View: FinCore ERP &amp; SRE ↔ Okta ITP &amp; 2-of-2 Break-Glass Vault)** | [`docs/RETHINK_BLUEPRINT.md`](RETHINK_BLUEPRINT.md) · [`docs/WORKBENCHES_2_3_4_ARCHITECTURE.md`](WORKBENCHES_2_3_4_ARCHITECTURE.md) · [`0trust-workforce-identity/docs/ARCHITECTURE.md`](https://github.com/c2pig/0trust-workforce-identity/blob/main/docs/ARCHITECTURE.md) |
| **`lab.0trust.dev/devsecops-supply-chain`** | **Routed (Workbench 3 · Cloud-Native DevSecOps & Continuous GRC · Parallel Rollout · `/api/devsecops-supply-chain/*` → Cloud Run `zerotrust-lab-devsecops` via `CLOUD_RUN_ORIGIN_DEVSECOPS_SUPPLY_CHAIN`)** | [`docs/WORKBENCHES_2_3_4_ARCHITECTURE.md`](WORKBENCHES_2_3_4_ARCHITECTURE.md) · [`0trust-devsecops-supply-chain/docs/ARCHITECTURE.md`](https://github.com/c2pig/0trust-devsecops-supply-chain/blob/main/docs/ARCHITECTURE.md) |
| **`lab.0trust.dev/sase-data-secops`** | **Routed (Workbench 4 · SASE, Data Security & SecOps SOAR · Parallel Rollout · consolidates Labs 5-7 · `/api/sase-data-secops/*` → Cloud Run `zerotrust-lab-sase-data-secops` via `CLOUD_RUN_ORIGIN_SASE_DATA_SECOPS`)** | [`docs/WORKBENCHES_2_3_4_ARCHITECTURE.md`](WORKBENCHES_2_3_4_ARCHITECTURE.md) · [`0trust-sase-data-secops/docs/ARCHITECTURE.md`](https://github.com/c2pig/0trust-sase-data-secops/blob/main/docs/ARCHITECTURE.md) |
| **`lab.0trust.dev/agent-federated-identity`** | **Live (Workbench 5 · Agent Federated Identity, procure-to-pay · Parallel Rollout · catalog status `live` · `/api/agent-federated-identity/*` → Cloud Run `zerotrust-lab-agent-p2p` via `CLOUD_RUN_ORIGIN_AGENT_FEDERATED_IDENTITY`, set to the deployed service; Cloud KMS ring `kr-agent-p2p`, Broker JWKS at `/api/agent-federated-identity/.well-known/jwks.json`, ServiceNow PDI via Secret Manager integration user, signed evidence in the retention-locked bucket `<project>-afi-evidence` (90-day claim), telemetry to Grafana via OTLP)** | [`0trust-agent-federated-identity/docs/ARCHITECTURE.md`](https://github.com/c2pig/0trust-agent-federated-identity/blob/main/docs/ARCHITECTURE.md) |
| **`lab.0trust.dev/ai-secops`** | **Draft (Workbench 6 · AI SecOps Analyst Agent · Parallel Rollout · catalog status `coming-next` pending apply · `/api/ai-secops/*` → Cloud Run `zerotrust-lab-ai-secops` via `CLOUD_RUN_ORIGIN_AI_SECOPS`, Pages fallback meanwhile; Cloud KMS ring `kr-ai-secops`, shared J08 `agent-egress-gw` registry `wb6-*`, secretless ES256/JWKS Tines 3B `0trust-secops` (fail-closed), signed evidence in `<project>-ais-evidence` & `ai-secops-ev-*`, Tempo Service Map & `0trust-wb-ai-secops`)** | [`0trust-ai-secops/docs/ARCHITECTURE.md`](https://github.com/c2pig/0trust-ai-secops/blob/main/docs/ARCHITECTURE.md) |

---

## 4. 3-Tier SVG Architecture Diagrams (`docs/diagrams/`)

Maintained automatically per [`.gemini/skills/architecture-diagram-sync/SKILL.md`](../.gemini/skills/architecture-diagram-sync/SKILL.md):

1. **Overall Platform Capability Zoom-In (5-Layer Platform View)**  
   ![Overall Platform Capability Zoom-In](diagrams/platform_capability_zoomin.svg)

2. **Lab 1 Top-Down Blueprint (Experience → Platform → Shared Observability)**  
   ![Lab 1 Top-Down Blueprint](diagrams/workforce_journey_blueprint_topdown.svg)

3. **Lab 1 Platform Capability Zoom-In (with Repo Metadata)**  
   ![Lab 1 Platform Capability Zoom-In](diagrams/workforce_journey_platform_capability_zoomin.svg)

4. **Lab 7 Architecture — Edge DLP, WebCrypto Envelope & BYOK Crypto-Shredding (`/data-byok`)**  
   ![Lab 7 Data & BYOK Architecture](diagrams/data_byok_architecture.svg)

5. **Lab 9 Architecture — Chaos & Cyber Resilience Tabletop Simulator (`/resilience-tabletop`)**  
   ![Lab 9 Resilience Tabletop Architecture](diagrams/resilience_tabletop_architecture.svg)

- **X-Ray Telemetry Drawer Theme**: Uses Chrome DevTools Light Mode palette (`#ffffff` / `#f1f3f4` surfaces, `#dadce0` borders, `#202124` / `#5f6368` text, `#1a73e8` active indicators) for high-contrast readability.

---

## Lab Runtime 3-Layer Test Scaffold & CI Coverage Guardrails

Standalone lab repositories implement a canonical, zero-dependency (`node:test` / `tsx --test`) 3-layer test suite paired with `@c2pig/lab-runtime`:

1. **Layer 1 (`tests/server.test.ts`)**: Cloud Run adapter, `X-Lab-Router-Secret` fail-closed `403` enforcement, `resolvePublicOrigin` host-header injection guards, `MemoryKvAdapter` / `FirestoreKvAdapter` invariants, and request-hardening (`413 PAYLOAD_TOO_LARGE` >64KB, `400 INVALID_JSON`, `400 MISSING_SESSION_ID`).
2. **Layer 2 (`tests/api.test.ts`)**: Domain API route handlers against `MemoryKvAdapter`, verifying session isolation and negative/error paths.
3. **Layer 3 (`tests/engine.test.ts` & `tests/selectors.test.ts`)**: Pure simulation engine state-transition invariants and deterministic UI selector derivations.

`0trust.dev` CI (`.github/workflows/ci.yml`) enforces `npm run test:coverage` (`node --test --experimental-test-coverage --test-coverage-lines=70`).

---

## Lease-Boundary State Isolation (`LabLeaseGuard`)

- **Lifecycle Hook (`@c2pig/lab-shell` `LabLeaseGuard`)**: Exposes `onLeaseEnded?: () => void`, invoked when the user clicks **End Lab** (`handleRelease()`) or when the 10-minute lease transitions away from `'active'` on expiry. Lab apps use this hook and unmount cleanup to purge in-memory/browser state between leases.

## Edge security signals and sign-in feed (J09 phase 1b)

Operational telemetry only (Grafana, best effort). It never changes a routing or lease decision and is never evidence.

```mermaid
flowchart LR
  V[Visitor or CI] --> R[Router worker]
  R -->|edge.turnstile.lease, edge.lease.started, edge.lease.ended, edge.lease.denied, edge.e2e.bypass| G[Grafana Loki via OTLP]
  A[Cloudflare Access logs API] --> P[Sign-in poller, GitHub Actions cron]
  O[Okta System Log API] --> P
  P -->|edge.signin, pseudonymized| G
```

- Router (`workers/lab-router/src/securitySignals.ts`): one OTLP log record for each Turnstile lease outcome (`pass`, `fail`, `error` with a reason), each lease denial on an API call, and each use of the E2E service-token bypass. Token values, JWTs, cookies and client IPs are never logged; the token id is the Access client id.
- E2E bypass rule: calls with the E2E service token must carry `X-CI-Run-Id` (the Playwright configs send `GITHUB_RUN_ID`). A bypass without a numeric run id is logged as `critical` (`e2e.outside_ci=true`); a run id from a network outside `E2E_EXPECTED_ASNS` (default 8075, GitHub-hosted runners) is a `warn`. The header is a tripwire beside the Access token, not authentication.
- Sign-in feed: superseded by the telemetry collector in `c2pig/managed-infrastructure` (`services/collector/`, which bundles its own copy of `signin-poller.mjs`); the legacy `signin-log-poller.yml` fallback in `0trust.dev` has been retired.

## Telemetry collector (J09 phase 3)

`c2pig/managed-infrastructure` `services/collector` is a dependency-free Node 22 service on Cloud Run (`zerotrust-collector`, private, invoked only by two service accounts; deployed by `managed-infrastructure/.github/workflows/deploy-collector.yml`). Cloud Scheduler calls `POST /collect` every 15 minutes. The service pulls Cloudflare Access, Okta and Entra sign-in logs (20 minute overlapping window, pseudonymised before anything is queued), the BigQuery billing views (`telemetry.daily_cost`, `telemetry.cost_per_task`) and a count-based ServiceNow reconciliation (a read-only `0trust_reader` user against ledger-backed `request:create` events), and publishes batches to the Pub/Sub topic `collector-events`. A push subscription (OIDC) calls `POST /process`, which exports OTLP logs to Grafana as service `0trust-collector`; failures retry, then go to `collector-events-dlq`. Every source reports a `collector.run` record (ok, skipped, failed) per run, so a failing or unconfigured source never stops the others and the silent-collector alert is real. KPI records are stamped at run time (Loki rejects entries far behind a stream's newest entry); `kpi.daily_cost` carries the latest billed day in its body. Records: `edge.signin`, `collector.run`, `kpi.cost_mtd`, `kpi.daily_cost`, `kpi.cost_per_task`, `kpi.servicenow_unmatched`. Terraform: `managed-infrastructure/stacks/envs/prod/gcp/telemetry-collector`.

```mermaid
flowchart LR
  SCH[Cloud Scheduler 15 min] -->|OIDC| C[Collector /collect]
  C -->|pull| CF[Cloudflare Access log]
  C -->|pull| OK[Okta System Log]
  C -->|pull| EN[Entra sign-in log]
  C -->|query| BQ[BigQuery billing views]
  C -->|read-only| SN[ServiceNow PDI]
  C -->|publish| PS[(Pub/Sub collector-events)]
  PS -->|push OIDC| P[Collector /process]
  PS -.->|after retries| DLQ[(collector-events-dlq)]
  P -->|OTLP logs| G[Grafana Cloud]
```

## Role dashboards and alert rules (J09 phase 2)

`c2pig/managed-infrastructure` (`grafana/roleDashboards.mjs`) defines seven dashboards (Executive, Security, Engineering and SRE, Auditor and Compliance, FinOps, Product and UX, Identity admin) and seven alert rules (ledger append failed, E2E token used outside CI, Turnstile failure spike, collector silent, agent loop over 5 hops, agent denied-call spike, tool outside the registry). Automated test runs that use the E2E service token must send `X-CI-Run-Id` (the UX agent harness sends the start time in milliseconds), otherwise the Security tile and alert read as an incident. `managed-infrastructure/grafana/provision-role-dashboards.mjs` (applied by `.github/workflows/grafana.yml`) upserts them into a `0trust roles` folder (not public). Queries read the JSON body of the emitted log records, so they do not depend on how Grafana renames OTLP attributes. Decision panels (decisions, denials, severity, denial reasons) read the afi.event/v1 events of every workbench; ledger, approval and evidence panels read Workbench 5 only. Router span panels show p95 latency and errors per lab route. Grafana shows control status only; the signed ledger is the evidence. The demo observability dashboard (`managed-infrastructure/grafana/provision-dashboard.mjs`, panels in `dashboard-zero-trust-observability.json`) is also private by default. `managed-infrastructure/grafana/workbenchDashboards.mjs` generates one dashboard per workbench (folder `0trust workbenches`) from one template: health (visits, visit length, 5xx, route latency and errors from router spans), decisions, a workbench-specific controls row, then the event log and slowest traces. Role and workbench dashboards link to each other. The WB1 and WB5 dashboards add an agent behaviour row (tool calls, blocks, loop breaker, hops, latency) from the gateway tool.call events and the WB5 engine events. A separate private dashboard (`0trust-agent-content`, folder `0trust private (admin only)`) shows WB1 prompts, responses and tool results from the `agent.content/v1` logs; the provisioner removes default viewer and editor access on that folder where the token allows it. The WB2 to WB4 dashboards show control panels from existing reason codes (JIT grants and revocations, GRC sign-offs and evidence drift, DLP findings and DPO holds).

- **Executive one-pager (Grafana)**: `managed-infrastructure/grafana/roleDashboards.mjs` adds the `0trust-role-executive` dashboard (decisions, denials, critical events, signed evidence rows, activity by workbench, sign-in failures) to the role dashboards provisioned by `provision-role-dashboards.mjs`. It reads the same `afi.event/v1` log bodies; cost per task joins from the BigQuery `exec_kpis` view once billing export has data.
- **Workbench observability contract**: `src/contracts/observability.json` (generated from `WORKBENCH_CATALOG` via `scripts/emit-observability-catalog.mjs`, verified in CI) holds per-workbench service regexes, control tiles, agent behavior mode, and topology metadata.

- **Lease id header (router)**: for a lease-gated lab the router forwards `X-Lab-Lease-Id`, the random 16 hex id the lease Durable Object minted when it granted the lease (returned by `/consume`). A client-supplied `X-Lab-Lease-Id` is always stripped, and calls without a granted lease (ungated labs, the E2E service token) carry none. It is never the lease token. Workbench 5 uses it to name its per-lease evidence bucket (`afi-ev-<id>`).

## Agent Platform pattern (J08)

Agentic workbenches run their agent on Vertex AI Agent Runtime with its own Agent Identity. Outbound calls leave through one shared **egress Agent Gateway** (`agent-egress-gw`, `c2pig/managed-infrastructure` `stacks/envs/prod/gcp/agent-platform`), which allows an agent to reach only the destinations registered for it in **Agent Registry**. Managed infrastructure owns the gateway, its IAP authorization extension and policy, and the reconcile scripts; each workbench owns its agent, its MCP endpoint and its registry entries (`agents.json`, prefixes `wb5`, `wb1`). Delegation, approvals and the evidence ledger stay in each workbench: the platform answers "may this agent call this endpoint", the workbench answers "on whose behalf, within what limits". Workbench 5 (`/agent-api/exchange`, `/agent-api/mcp`) runs this path in enforce mode. Workbench 1 adds an optional comparison mission (`/agent-api/mcp`, `POST /api/agentic-ai/platform-run`) that shows what the platform gateway decides next to what its own MCP gateway decides. Decision events `egress.allowed`, `egress.denied` (`EGRESS_DENIED`) and `registry.resolved` use the `afi.event/v1` schema, so the workbench dashboards in Grafana show them.

```mermaid
flowchart LR
  A5["WB5 agent (Agent Runtime)"] --> GW["agent-egress-gw (managed-infrastructure)"]
  A1["WB1 comparison agent (Agent Runtime)"] --> GW
  GW -.->|"registered only"| REG["Agent Registry: wb5-*, wb1-*"]
  GW --> M5["WB5 /agent-api/*: Broker, Gateway, ledger"]
  GW --> M1["WB1 /agent-api/mcp: OBO, schema pinning, kill switch"]
```

