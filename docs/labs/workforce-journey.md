# Lab 1 Architecture: Workforce Identity Lifecycle (`/workforce-journey`)

> **Zoom Level:** 2.5 (Lab Assembly + Infrastructure Mapping)  
> **Parent Overview:** [`docs/ARCHITECTURE.md`](../ARCHITECTURE.md)  
> **Experience Archetype:** **Archetype A** (3-Seat Role-Play: *Finance Ops · FinCore Treasury ERP* ↔ *Finance Manager · AccessGuard PAM* ↔ *SecOps · Identity Threat Console*)  
> **Architecture SVGs:** [`workforce_journey_blueprint_topdown.svg`](../diagrams/workforce_journey_blueprint_topdown.svg) · [`workforce_journey_platform_capability_zoomin.svg`](../diagrams/workforce_journey_platform_capability_zoomin.svg)

---

## 1. End-to-End 3-Seat Workforce IAM & CAEP Architecture

```mermaid
flowchart TB
    subgraph Seats ["Archetype A: 3-Seat Role-Play (RoleSwitcherBar.tsx · dropdown)"]
        S_Maya["Seat 1: Maya Lin (Finance Ops · FinCore Treasury ERP + Access Hub)"]
        S_Marcus["Seat 2: Marcus Chen (Finance Manager · AccessGuard Approval Inbox)"]
        S_Priya["Seat 3: Priya Nair (SecOps · Identity Threat Console)"]
    end

    subgraph Edge ["Same-Origin Routing (https://lab.0trust.dev/workforce-journey)"]
        Router["0trust-lab-router (CF Worker · injects X-Lab-Router-Secret & X-Verified-User-*)"]
        Pages["Cloudflare Pages (Static SPA dist/)"]
        Router -->|"Static SPA"| Pages
    end

    subgraph CloudRun ["GCP Cloud Run API (/api/workforce-journey/* · @c2pig/lab-runtime)"]
        Provision["POST /api/workforce-journey/login-provision (SCIM 2.0 + SoD Check)"]
        JitSubmit["POST /api/workforce-journey/jit-submit & /pam/requests"]
        JitDecide["POST /api/workforce-journey/jit-decision & /pam/requests/:id/{approve,deny}"]
        Protected["POST /api/workforce-journey/protected-call (HS256 Bearer + Revocation Check)"]
        Logout["POST /api/workforce-journey/logout (CAEP Universal Logout)"]
        Entra["GET /api/workforce-journey/entra/{login,callback,session} (PKCE + HttpOnly Ticket)"]
        Firestore["Firestore Native (kv_state · lab1:{dir,jit-req,pam,revoked,pkce,entra-oidc}:* · 1h TTL)"]
        Provision & JitSubmit & JitDecide & Protected & Logout & Entra <--> Firestore
    end

    subgraph Upstream ["Upstream Reference & Live IdP Integration"]
        IamDemo["c2pig/iam-demo (Pillar 2 Upstream Reference · SCIM/JML/PAM)"]
        Graph["Microsoft Entra External ID + Graph API (Live Mode Optional)"]
    end

    S_Maya --> Router
    S_Marcus --> Router
    S_Priya --> Router
    Router -->|"/api/workforce-journey/*"| CloudRun
    CloudRun -.->|"Optional Live Mode"| Graph
    IamDemo -.->|"Reference Patterns"| CloudRun
```

---

## 2. Distributed Repo & Module Ownership

| Lab Stage & Seat | Plain-English Purpose | Owning File / Source | Provisioning Infrastructure |
| :--- | :--- | :--- | :--- |
| **Seat 1 (`maya-ops`) — SCIM 2.0 & 15m JIT Request** | Trigger `403` standing-privilege wall in FinCore ERP, submit time-bound 15m JIT elevation, and inspect Segregation of Duties (SoD) rules | [`0trust-lab-workforce-journey`](https://github.com/c2pig/0trust-lab-workforce-journey) (`src/components/workforce/FinCoreErpSeat.tsx`, `server/routes/{login-provision,jit-submit,protected-call}.ts`) | `managed-infrastructure/modules/cloudflare-pages-lab?ref=v1.0.0` (SPA) |
| **Seat 2 (`marcus-mgr`) — Vendored PAM Approval Desk** | Approve or deny Maya's JIT request with `Audit Approver` JWT claim & self-approval block | [`0trust-lab-workforce-journey`](https://github.com/c2pig/0trust-lab-workforce-journey) (`src/components/workforce/AccessGuardPamSeat.tsx`, `server/pam/*`) | `managed-infrastructure/modules/cloud-run-lab?ref=v1.0.0` + Firestore `kv_state` |
| **Seat 3 (`priya-secops`) — Identity Threat & CAEP Logout** | Monitor active JIT sessions and fire Universal Logout (`CAEP`) revocation cascade (`401` on subsequent token replay) | [`0trust-lab-workforce-journey`](https://github.com/c2pig/0trust-lab-workforce-journey) (`src/components/workforce/IdentityThreatMonitorSeat.tsx`, `server/routes/logout.ts`) | `managed-infrastructure/modules/entra-external-ciam?ref=v1.0.0` (Optional live Graph) |
| **Upstream Reference & Shared Packages** | Pillar 2 Workforce IAM reference + `@c2pig/lab-{contracts,shell,runtime}` (`useVerifiedUser` via `/api/auth/me`, `LabLeaseGuard`, `XRayTelemetryDrawer`) | [`iam-demo`](https://github.com/c2pig/iam-demo) · [`0trust.dev`](https://github.com/c2pig/0trust.dev) | [`0trust-lab-workforce-journey/infra/terraform`](https://github.com/c2pig/0trust-lab-workforce-journey/tree/main/infra/terraform) (`gs://0trust-dev-tfstate`) |

---

## 3. Security Invariants Enforced

1. **Zero Standing Privileges & Self-Approval Prevention**: Protected ERP actions fail closed (`403`) until a manager (`Audit Approver`) signs off on a time-bound (`<= 15m`) JIT request; self-approval is rejected server-side.
2. **Fail-Closed Cryptographic Tokens (`HS256`)**: `workforceJourneyCrypto.ts` fails closed in production if `LAB1_JWT_SECRET` is missing or `< 16` chars and enforces `alg === 'HS256'` + `exp` claims.
3. **Instant CAEP Universal Logout (`lab1:revoked:*`)**: Revocation writes a `jti` tombstone into Firestore `kv_state` (`1h TTL`) so any subsequent replay fails immediately with `401`.
4. **PKCE + `HttpOnly` OIDC Callback Hygiene**: Entra External ID OAuth callbacks validate `state`/`nonce` and store session tickets in `HttpOnly; SameSite=Lax` cookies (`lab1_entra_ticket`) with zero PII or tokens in redirect URLs.
5. **Origin Protection & Per-Session Isolation**: All `/api/workforce-journey/*` routes enforce constant-time `X-Lab-Router-Secret` validation and 64 KB body limits via `@c2pig/lab-runtime`, with `XRayTelemetryDrawer` streaming W3C `traceparent` proofs.
