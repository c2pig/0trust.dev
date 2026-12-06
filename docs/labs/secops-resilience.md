# Lab 3 Architecture: AI Supply Chain & Runtime Kill Switch (`/secops-resilience`)

> **Zoom Level:** 2.5 (Lab Assembly + Infrastructure Mapping)  
> **Parent Overview:** [`docs/ARCHITECTURE.md`](../ARCHITECTURE.md)  
> **Experience Archetype:** **Archetype B + C** (3-Seat Incident War Room + Supply-Chain Gate: *MLSecOps · CI/CD & AI-BOM Gate* ↔ *SOC Lead · Runtime War Room* ↔ *CISO · Dual-Custody Co-Signer*)  
> **Architecture SVG:** [`secops_resilience_architecture.svg`](https://github.com/c2pig/0trust-lab-secops-resilience/blob/main/docs/diagrams/secops_resilience_architecture.svg)

---

## 1. End-to-End 3-Seat Supply-Chain & Kill-Switch Architecture

```mermaid
flowchart TB
    subgraph Seats ["3-Seat War Room & Supply-Chain Gate (RoleSwitcherBar.tsx)"]
        S_ML["Seat 1: Kieran Patel (MLSecOps · Supply-Chain Admission Console)"]
        S_SOC["Seat 2: Nadia Morales (SOC Lead · Canary & Kill-Switchboard)"]
        S_CISO["Seat 3: Morgan Vance (CISO · Tier-3 Dual-Custody Break-Glass Vault)"]
    end

    subgraph Edge ["Same-Origin Routing (https://lab.0trust.dev/secops-resilience)"]
        Router["0trust-lab-router (CF Worker · X-Lab-Router-Secret)"]
        Pages["Cloudflare Pages (Static SPA dist/)"]
        Router -->|"Static SPA"| Pages
    end

    subgraph CloudRun ["GCP Cloud Run API (/api/secops-resilience/* · @c2pig/lab-runtime)"]
        PRs["GET /prs & /pipeline-runs & POST /create-pr (c2pig/0trust-lab3-agent-sample)"]
        VerifyBom["POST /verify-bom (CycloneDX AI-BOM + Sigstore Rekor Verify -> 403 AI_BOM_HASH_MISMATCH)"]
        Canary["POST /canary-probe (CUST-CANARY-999 + >$50/min Velocity -> 423 CANARY_TRIPWIRE_TRIGGERED)"]
        Kill["POST /kill-switch (Tier 1 MCP Freeze / Tier 2 GCP IAM Disable / Tier 3 Dual-Custody)"]
        Firestore["Firestore Native (kv_state · secops-resilience:* · 1h TTL)"]
        PRs & VerifyBom & Canary & Kill <--> Firestore
    end

    subgraph LiveIntegrations ["Live Cloud & External Verifiers"]
        SampleRepo["c2pig/0trust-lab3-agent-sample (PR #1 Drifted vs PR #2 Attested)"]
        Rekor["Sigstore Rekor API (rekor.sigstore.dev)"]
        Vertex["GCP Vertex AI (gemini-2.5-flash-lite via ADC)"]
        GcpIam["GCP IAM (disable/enable disposable AGENT_RUNTIME_SA_EMAIL)"]
    end

    S_ML & S_SOC & S_CISO --> Router
    Router -->|"/api/secops-resilience/*"| CloudRun
    PRs --> SampleRepo
    VerifyBom --> Rekor
    Canary --> Vertex
    Kill --> GcpIam
```

---

## 2. Distributed Repo & Module Ownership

| Lab Stage & Seat | Plain-English Purpose | Owning File / Source | Provisioning Infrastructure |
| :--- | :--- | :--- | :--- |
| **Seat 1 (`mlsecops`) — AI-BOM & Sigstore Admission Gate** | Inspect live PR diffs from `c2pig/0trust-lab3-agent-sample`, verify CycloneDX AI-BOM prompt/model SHA-256 + Rekor log entry, and enforce `403 AI_BOM_HASH_MISMATCH` | [`0trust-lab-secops-resilience`](https://github.com/c2pig/0trust-lab-secops-resilience) (`src/components/secops-resilience/MlSecOpsBomSeat.tsx`, `server/routes/{prs,verify-bom}.ts`) | `managed-infrastructure/modules/cloudflare-pages-lab?ref=v1.0.0` (SPA) |
| **Seat 2 (`soc-commander`) — Canary Tripwires & Kill Switch** | Dispatch support tickets to trigger `CUST-CANARY-999` exfiltration or `>$50/min` velocity loops (`423 CANARY_TRIPWIRE_TRIGGERED`) and fire Tier 1/2 containment | [`0trust-lab-secops-resilience`](https://github.com/c2pig/0trust-lab-secops-resilience) (`src/components/secops-resilience/SocKillSwitchSeat.tsx`, `server/routes/{canary-probe,kill-switch}.ts`) | `managed-infrastructure/modules/cloud-run-lab?ref=v1.1.0` (`enable_vertex_ai = true`, `enable_quarantine_target_sa = true`) |
| **Seat 3 (`ciso-cosigner`) — Tier-3 Dual-Custody Break-Glass** | Require in-browser WebCrypto ECDSA P-256 dual-custody co-signing (`403 DUAL_CUSTODY_REQUIRED` otherwise) for Tier-3 global breaker or `RESET` | [`0trust-lab-secops-resilience`](https://github.com/c2pig/0trust-lab-secops-resilience) (`src/components/secops-resilience/CisoDualCustodySeat.tsx`) | Browser WebCrypto + Firestore `kv_state` (`1h TTL`) |
| **Sample Fixture & Upstream Policy Reference** | Live PR #1 (drifted) / PR #2 (attested) fixture + upstream MCP/kill-switch policy schemas + `@c2pig/*` packages | [`0trust-lab3-agent-sample`](https://github.com/c2pig/0trust-lab3-agent-sample) · [`agent-governance`](https://github.com/c2pig/agent-governance) · [`0trust.dev`](https://github.com/c2pig/0trust.dev) | [`0trust-lab-secops-resilience/infra/terraform`](https://github.com/c2pig/0trust-lab-secops-resilience/tree/main/infra/terraform) |

---

## 3. Security Invariants Enforced

1. **Cryptographic AI-BOM Admission (`403 AI_BOM_HASH_MISMATCH`)**: Unpinned system prompts, missing Sigstore Rekor entries, or unauthorized `unlimited_recursive_tool_loop` mutations fail closed at admission.
2. **Canary & Cost-Loop Runtime Tripwires (`423 CANARY_TRIPWIRE_TRIGGERED`)**: Any `CUST-CANARY-999` record read or runaway refund velocity (`>$50/min`) locks the runtime and activates the 3-Tier Kill Switchboard.
3. **Disposable Target Quarantine (`TIER_2_IAM_DENY`)**: Live GCP mode disables only the scoped sandbox service account (`AGENT_RUNTIME_SA_EMAIL`) via Cloud Run ADC (`roles/iam.serviceAccountAdmin`).
4. **2-of-2 Dual-Custody Break-Glass (`403 DUAL_CUSTODY_REQUIRED`)**: Tier-3 Global Fleet Circuit Breaker requires an ECDSA P-256 CISO co-signature before execution.
5. **Router Secret & W3C Telemetry**: Protected by `@c2pig/lab-runtime` constant-time `X-Lab-Router-Secret` validation and streamed to `XRayTelemetryDrawer` with JWT/secret redaction.
