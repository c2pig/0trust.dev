# Lab 4 Architecture: DevSecOps & Supply-Chain Gatekeeper (`/devsecops-gatekeeper`)

> **Zoom Level:** 2.5 (Lab Assembly + Infrastructure Mapping)  
> **Parent Overview:** [`docs/ARCHITECTURE.md`](../ARCHITECTURE.md)  
> **Experience Archetype:** **Archetype C** (2-Seat Diagnose & Patch / POE: *Release Engineer · Pull Request & CI Runner* ↔ *AppSec Gatekeeper · Syft/Cosign & OPA/Rego Workbench*)  
> **Architecture SVG:** [`devsecops_gatekeeper_architecture.svg`](https://github.com/c2pig/0trust-lab-devsecops-gatekeeper/blob/main/docs/diagrams/devsecops_gatekeeper_architecture.svg)

---

## 1. End-to-End 2-Seat Supply-Chain Admission Architecture

```mermaid
flowchart TB
    subgraph Seats ["Archetype C: 2-Seat Diagnose & Patch (RoleSwitcherBar.tsx · dropdown)"]
        S_Dev["Seat 1: Jordan Lee (Release Engineer · GitHub PR & CI Runner)"]
        S_AppSec["Seat 2: Sora Takahashi (AppSec Gatekeeper · Syft/Cosign & OPA/Rego Workbench)"]
    end

    subgraph Edge ["Same-Origin Routing (https://lab.0trust.dev/devsecops-gatekeeper)"]
        Router["0trust-lab-router (CF Worker · X-Lab-Router-Secret)"]
        Pages["Cloudflare Pages (Static SPA dist/)"]
        Router -->|"Static SPA"| Pages
    end

    subgraph CloudRun ["GCP Cloud Run API (/api/devsecops-gatekeeper/* · @c2pig/lab-runtime)"]
        Runs["GET /api/devsecops-gatekeeper/pipeline-runs (GitHub Actions 5-Job Scanner DAG)"]
        Eval["POST /api/devsecops-gatekeeper/evaluate-pr"]
        Crypto["WebCrypto ECDSA P-256 / SHA-256 SLSA v1.0 Provenance Verifier"]
        Opa["Real OPA/Rego WASM Evaluator (@open-policy-agent/opa-wasm · policies/gatekeeper.wasm)"]
        Firestore["Firestore Native (kv_state · lab4:devsecops:<sessionId> · 1h TTL)"]
        Eval --> Crypto --> Opa <--> Firestore
    end

    S_Dev & S_AppSec --> Router
    Router -->|"/api/devsecops-gatekeeper/*"| CloudRun
```

---

## 2. Distributed Repo & Module Ownership

| Lab Stage & Seat | Plain-English Purpose | Owning File / Source | Provisioning Infrastructure |
| :--- | :--- | :--- | :--- |
| **Seat 1 (`developer`) — PR Queue & 5-Job Scanner DAG** | Inspect `PR #418`–`PR #422` diffs, live GitHub Actions fan-in scanner DAG (`Syft`, `Gitleaks`, `Checkov`), and optional `Simulate Tampered SLSA Provenance` trap | [`0trust-lab-devsecops-gatekeeper`](https://github.com/c2pig/0trust-lab-devsecops-gatekeeper) (`src/pages/DevSecOpsGatekeeperPage.tsx`, `src/components/ScannerDag.tsx`) | `managed-infrastructure/modules/cloudflare-pages-lab?ref=v1.0.0` (SPA) |
| **Seat 2 (`appsec-gate`) — OPA/Rego Policy & Cosign Gate** | Toggle admission clauses (`require_pinned_sha`, `block_secrets`, `require_cosign_oidc`, `block_public_acl`), evaluate real `gatekeeper.wasm`, and inspect attestation bundles | [`0trust-lab-devsecops-gatekeeper`](https://github.com/c2pig/0trust-lab-devsecops-gatekeeper) (`policies/gatekeeper.rego`, `server/routes/opaEvaluator.ts`, `src/engine/attestationCrypto.ts`) | `managed-infrastructure/modules/cloud-run-lab?ref=v1.0.0` + Firestore `kv_state` |
| **Shared Shell, Runtime & Reusable Prebuild** | `@c2pig/lab-{contracts,shell,runtime}` + `reusable-lab-deploy.yml` (`opa build` prebuild hook compiling `gatekeeper.wasm`) | [`0trust.dev`](https://github.com/c2pig/0trust.dev) | [`0trust-lab-devsecops-gatekeeper/infra/terraform`](https://github.com/c2pig/0trust-lab-devsecops-gatekeeper/tree/main/infra/terraform) (`gs://0trust-dev-tfstate`) |

---

## 3. Security Invariants Enforced

1. **Real Compiled OPA/Rego WASM Gate (`data.zerotrust.admission.result`)**: Server-side evaluation runs `policies/gatekeeper.wasm` via `@open-policy-agent/opa-wasm` and fails closed with `HTTP 403 DENY` on any unmet admission clause.
2. **Cryptographic SLSA v1.0 / Cosign Provenance Verification**: Both Cloud Run and browser fallback verify canonical ECDSA P-256 / SHA-256 provenance signatures via WebCrypto `crypto.subtle.verify` and reject tampered bundles.
3. **4-Clause Policy Matrix**: Enforces pinned third-party GitHub Action SHAs (`require_pinned_sha`), zero leaked secrets (`block_secrets`), keyless Cosign OIDC attestation (`require_cosign_oidc`), and no public bucket ACLs (`block_public_acl`).
4. **Hardened Request & State Hygiene**: `MAX_BODY_BYTES = 65536`, strict `Set`-based `pr_preset` validation, `Cache-Control: no-store`, `1h TTL` Firestore session isolation, and constant-time `X-Lab-Router-Secret` protection.
