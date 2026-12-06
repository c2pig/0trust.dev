# Lab 8 Architecture: Continuous Compliance & BNM RMiT / ISO 27001 Mapper (`/grc-compliance`)

> **Zoom Level:** 2.5 (Lab Assembly + Infrastructure Mapping)  
> **Parent Overview:** [`docs/ARCHITECTURE.md`](../ARCHITECTURE.md)  
> **Experience Archetype:** **Archetype D** (2-Seat Audit & Drift Investigation: *Cloud Engineer · Multi-Cloud Posture & Drift Injector* ↔ *GRC Auditor · Regulatory Control & Evidence Workbench*)  
> **Architecture SVG:** [`grc_compliance_architecture.svg`](https://github.com/c2pig/0trust-lab-grc-compliance/blob/main/docs/diagrams/grc_compliance_architecture.svg)

---

## 1. End-to-End 2-Seat Drift ↔ Auditor Evidence Architecture

```mermaid
flowchart TB
    subgraph Seats ["Archetype D: 2-Seat Drift ↔ Auditor Lens (RoleSwitcherBar.tsx · dropdown)"]
        S_CE["Seat 1: Rohan Verma (Cloud Engineer · Multi-Cloud Posture & Drift Injector)"]
        S_Aud["Seat 2: Claire Dubois (GRC Auditor · Regulatory Control & Evidence Workbench)"]
    end

    subgraph Edge ["Same-Origin Routing (https://lab.0trust.dev/grc-compliance)"]
        Router["0trust-lab-router (CF Worker · X-Lab-Router-Secret)"]
        Pages["Cloudflare Pages (Static SPA dist/)"]
        Router -->|"Static SPA"| Pages
    end

    subgraph CloudRun ["GCP Cloud Run API (/api/grc-compliance/* · @c2pig/lab-runtime)"]
        Posture["POST /api/grc-compliance/posture (INJECT_DRIFT / REMEDIATE / RESET -> SHA-256 Digest)"]
        Verify["POST /api/grc-compliance/verify (Fail-Closed 409 EVIDENCE_DRIFT_MISMATCH Gate)"]
        Firestore["Firestore Native (kv_state · lab8:grc:<sessionId> · 1h TTL)"]
        Posture & Verify <--> Firestore
    end

    S_CE & S_Aud --> Router
    Router -->|"/api/grc-compliance/*"| CloudRun
```

---

## 2. Distributed Repo & Module Ownership

| Lab Stage & Seat | Plain-English Purpose | Owning File / Source | Provisioning Infrastructure |
| :--- | :--- | :--- | :--- |
| **Seat 1 (`cloud-engineer`) — Posture & Drift Injector** | Inject Drift 8A (`IAM_MFA_BYPASS`), 8B (`BACKUP_WORM_DISABLED`), or 8C (`PII_UNMASKED`), observe mapped clause impact across BNM RMiT / ISO 27001:2022 / NIST CSF 2.0, and remediate | [`0trust-lab-grc-compliance`](https://github.com/c2pig/0trust-lab-grc-compliance) (`src/pages/GrcCompliancePage.tsx`, `server/routes/posture.ts`) | `managed-infrastructure/modules/cloudflare-pages-lab?ref=v1.0.0` (SPA) |
| **Seat 2 (`auditor`) — Fail-Closed Evidence Workbench** | Attempt auditor `MARK_PASS` sign-off (blocked with `409 EVIDENCE_DRIFT_MISMATCH` while any posture is `DRIFT`), verify fresh SHA-256 evidence digests, and export attestation pack | [`0trust-lab-grc-compliance`](https://github.com/c2pig/0trust-lab-grc-compliance) (`server/routes/verify.ts`, `src/engine/grcComplianceEngine.ts`) | `managed-infrastructure/modules/cloud-run-lab?ref=v1.1.0` + Firestore `kv_state` |
| **Shared Shell & Runtime** | `@c2pig/lab-{contracts,shell,runtime}` (`LabLeaseGuard`, `RoleSwitcherBar`, `XRayTelemetryDrawer`, `useVerifiedUser`, `FirestoreStateStore`) | [`0trust.dev`](https://github.com/c2pig/0trust.dev) | [`0trust-lab-grc-compliance/infra/terraform`](https://github.com/c2pig/0trust-lab-grc-compliance/tree/main/infra/terraform) (`gs://0trust-dev-tfstate`) |

---

## 3. Security & Evidence Integrity Invariants Enforced

1. **Fail-Closed Auditor Verification (`409 EVIDENCE_DRIFT_MISMATCH`)**: `POST /api/grc-compliance/verify` rejects `MARK_PASS` whenever underlying posture checks (`CHK-IAM-01`, `CHK-BKP-02`, `CHK-DLP-03`) are in `DRIFT`.
2. **Cryptographic SHA-256 Evidence Digests**: Every posture mutation computes a fresh WebCrypto SHA-256 digest over `(session_id, drift_id, posture_status, timestamp)` to prevent stale evidence reuse.
3. **Cross-Framework Control Mapping**: Live posture signals map deterministically to **BNM RMiT**, **ISO/IEC 27001:2022**, and **NIST CSF 2.0** clauses in `grcComplianceContract.ts`.
4. **Hardened Origin & Session Hygiene**: Constant-time `X-Lab-Router-Secret` validation, 64 KB body limit, `1h TTL` Firestore state isolation (`lab8:grc:<sessionId>`), and redacted W3C `traceparent` telemetry in `XRayTelemetryDrawer`.
