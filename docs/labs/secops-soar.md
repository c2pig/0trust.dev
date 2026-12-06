# Lab 6 Architecture: Live SecOps Detection & Automated SOAR (`/secops-soar`)

> **Zoom Level:** 2.5 (Lab Assembly + Infrastructure Mapping)  
> **Parent Overview:** [`docs/ARCHITECTURE.md`](../ARCHITECTURE.md)  
> **Experience Archetype:** **Archetype B** (2-Seat Incident War Room: *Target Identity · Workforce SaaS Portal* ↔ *SOC Tier 2 · SIEM Queue & SOAR Playbook Engine*)  
> **Architecture SVG:** [`secops_soar_architecture.svg`](https://github.com/c2pig/0trust-lab-secops-soar/blob/main/docs/diagrams/secops_soar_architecture.svg)

---

## 1. End-to-End 2-Seat Detection & SOAR Containment Architecture

```mermaid
flowchart TB
    subgraph Seats ["2-Seat Incident War Room (RoleSwitcherBar.tsx · dropdown)"]
        S_User["Seat 1: Tyler Brooks (Target Identity · Workforce SaaS Portal)"]
        S_SOC["Seat 2: Amina Diallo (SOC Tier 2 · SIEM Queue & SOAR Playbook Engine)"]
    end

    subgraph Edge ["Same-Origin Routing (https://lab.0trust.dev/secops-soar)"]
        Router["0trust-lab-router (CF Worker · X-Lab-Router-Secret)"]
        Pages["Cloudflare Pages (Static SPA dist/)"]
        Router -->|"Static SPA"| Pages
    end

    subgraph CloudRun ["GCP Cloud Run API (/api/secops-soar/* · @c2pig/lab-runtime)"]
        Ingest["POST /api/secops-soar/ingest (Sigma Rule Matcher: SIGMA-AUTH-001 / GEO-002 / CLOUD-003)"]
        Contain["POST /api/secops-soar/contain (CAEP Logout / WAF ASN Block / Agent Kill Switch)"]
        Firestore["Firestore Native (kv_state · lab6:soar:<sessionId> · 1h TTL)"]
        Ingest & Contain <--> Firestore
    end

    S_User & S_SOC --> Router
    Router -->|"/api/secops-soar/*"| CloudRun
    Contain -->|"401 CAEP / 403 WAF / 423 Quarantine"| S_User
```

---

## 2. Distributed Repo & Module Ownership

| Lab Stage & Seat | Plain-English Purpose | Owning File / Source | Provisioning Infrastructure |
| :--- | :--- | :--- | :--- |
| **Seat 1 (`compromised-user`) — Workforce SaaS Portal** | Launch corporate apps (`Workforce Identity Portal`, `Cloud Financial Ledger`, `Production Ledger Storage`) and observe real `401`/`403`/`423` blocks after SOAR containment | [`0trust-lab-secops-soar`](https://github.com/c2pig/0trust-lab-secops-soar) (`src/pages/SecopsSoarPage.tsx`, `src/engine/secopsSoarSelectors.ts`) | `managed-infrastructure/modules/cloudflare-pages-lab?ref=v1.1.0` (SPA) |
| **Seat 2 (`soc-analyst`) — Sigma Detection & SOAR Engine** | Ingest attack telemetry (`CREDENTIAL_STUFFING`, `IMPOSSIBLE_TRAVEL`, `PUBLIC_BUCKET_CANARY`), match Sigma rules, run SOAR playbooks, and export MTTD/MTTR timelines | [`0trust-lab-secops-soar`](https://github.com/c2pig/0trust-lab-secops-soar) (`server/routes/{ingest,contain}.ts`, `src/engine/secopsSoarEngine.ts`) | `managed-infrastructure/modules/cloud-run-lab?ref=v1.1.0` + Firestore `kv_state` |
| **Shared Shell & Runtime** | `@c2pig/lab-{contracts,shell,runtime}` (`LabLeaseGuard`, `RoleSwitcherBar`, `XRayTelemetryDrawer`, `useVerifiedUser`, `StateStore`, `@c2pig/lab-runtime/testing`) | [`0trust.dev`](https://github.com/c2pig/0trust.dev) | [`0trust-lab-secops-soar/infra/terraform`](https://github.com/c2pig/0trust-lab-secops-soar/tree/main/infra/terraform) (`gs://0trust-dev-tfstate`) |

---

## 3. Security Invariants Enforced

1. **Deterministic Sigma Rule Matching**: Strict `Set`-validated scenarios map deterministically to `SIGMA-AUTH-001`, `SIGMA-GEO-002`, and `SIGMA-CLOUD-003` with bounded `MAX_BODY_BYTES = 65536`.
2. **Idempotent SOAR Containment (`CAEP` / `WAF` / `Kill Switch`)**: Executing `CAEP_UNIVERSAL_LOGOUT`, `WAF_BLOCK_ASN`, or `AGENT_KILL_SWITCH` transitions the compromised user's portal to fail-closed `401 CAEP_SESSION_REVOKED`, `403`, or `423` while preserving deterministic `mttr_ms`.
3. **Synchronous Firestore TTL & Session Isolation**: State under `lab6:soar:<sessionId>` (`1h TTL`) is checked synchronously against `expireAt` on every read.
4. **Fail-Closed Router Auth & Redacted Telemetry**: `@c2pig/lab-runtime` enforces constant-time `X-Lab-Router-Secret`, strips secrets, and streams W3C `traceparent` proofs to `XRayTelemetryDrawer`.
