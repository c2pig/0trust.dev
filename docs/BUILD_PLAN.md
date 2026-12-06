# 0trust.dev Portfolio & Value-Stream Build Plan

> **Purpose:** Master execution tracker for the `0trust.dev` Zero Trust AI & Cloud Security portfolio, tracking completed foundation sprints, live interactive Value Stream playgrounds, hosting/DNS cutover, and upcoming roadmap milestones.

---

## Overall Progress Snapshot

| Phase | Scope | Status | Key Deliverable / PR |
| :--- | :--- | :---: | :--- |
| **Sprint 1** | Pillar 1: Agent Identity (`cross-cloud-agent-identity`) | ✅ **Complete** | [PR #3](https://github.com/c2pig/cross-cloud-agent-identity/pull/3) · Tag `backup/post-sprint-1` |
| **Sprint 2** | Portfolio Hub Initialization (`0trust.dev`) | ✅ **Complete** | Executive thesis, 5-Pillar Mermaid topology |
| **Sprint 3** | Pillar 0: Platform IaC (`managed-infrastructure`) | ✅ **Complete** | [PR #4](https://github.com/c2pig/managed-infrastructure/pull/4) · Tag `backup/post-sprint-3` |
| **Sprint 4** | Pillar 2: Workforce IAM (`iam-demo`) | ✅ **Complete** | [PR #3](https://github.com/c2pig/iam-demo/pull/3) & [PR #4](https://github.com/c2pig/iam-demo/pull/4) · 32 tests passing |
| **Sprint 5** | Pillar 3: MCP Governance (`agent-governance`) | ✅ **Complete** | [PR #2](https://github.com/c2pig/agent-governance/pull/2) · 7 guardrails evals passing |
| **Sprint 6** | Pillar 4: System of Action (`now-erp-overlay-app`) | ✅ **Complete** | [PR #1](https://github.com/c2pig/now-erp-overlay-app/pull/1) & [PR #2](https://github.com/c2pig/now-erp-overlay-app/pull/2) · `now-sdk build` verified |
| **Sprint 7** | `0trust.dev` Web App + **Value Stream 1** (`/agentic-transaction`) | ✅ **Complete** | [PR #1](https://github.com/c2pig/0trust.dev/pull/1) · Tag `backup/post-sprint-7` |
| **Sprint 8** | Production Hosting, `0trust.dev` DNS Cutover & Edge Reset API | ✅ **Complete** | Cloudflare Pages + KV + DNS ([Terraform Run](https://github.com/c2pig/0trust.dev/actions/runs/44339578916) · [Deploy Run](https://github.com/c2pig/0trust.dev/actions/runs/44339636621)) |
| **Sprint 9** | **Value Stream 2** (`/workforce-journey`) | ✅ **Complete** | JML/SCIM/JIT + Cloudflare CASB/SASE + Okta ITP/SSF/CAEP (`0trust-lab-workforce-journey`) |
| **Sprint 10** | **Value Stream 3** (`/secops-resilience`) | ✅ **Complete** | SLSA L3 / Cosign / AI-BOM + Canary Tripwires + 3-Tier Kill Switch (`0trust-lab-secops-resilience`) |
| **Sprint 11** | Live Cloud Mode, `LabLeaseDO` Turnstile & Cross-Repo Contract Sync | ✅ **Complete** | `LabLeaseDO` (`300s` lease + Turnstile) + `sync-to-hub.yml` / `sync-from-lab.yml` |
| **Sprint 12** | **Lab 4**: DevSecOps & Supply-Chain Gatekeeper (`/devsecops-gatekeeper`) | ✅ **Complete** | SBOM (Syft) + SAST/IaC scan + Sigstore Cosign + OPA/Rego WASM (`0trust-lab-devsecops-gatekeeper`) |
| **Sprint 13** | **Lab 5**: Zero-Trust SASE & Browser-to-Origin Tunnel (`/sase-tunnel`) | ✅ **Complete** | Cloudflare Access + Tunnel + Gateway DNS DoH filtering (`0trust-lab-sase-tunnel`) |
| **Sprint 14** | **Lab 6**: Live SecOps Detection & Automated SOAR Playbook (`/secops-soar`) | ✅ **Complete** | Sigma detection + SOAR CAEP/WAF/Kill-Switch containment (`0trust-lab-secops-soar`) |
| **Sprint 15** | **Lab 7**: Data Classification, Masking & BYOK Crypto-Shredding (`/data-byok`) | ✅ **Complete** | Edge DLP/Tokenization + WebCrypto envelope encryption + Tenant key revocation (`$0`) |
| **Sprint 16** | **Lab 8**: Continuous Compliance & BNM RMiT / ISO 27001 Mapper (`/grc-compliance`) | ✅ **Complete** | Automated posture drift mapped to BNM RMiT, NIST CSF 2.0 & ISO 27001 (`0trust-lab-grc-compliance`) |
| **Sprint 17** | **Lab 9**: Chaos & Cyber Resilience Tabletop Simulator (`/resilience-tabletop`) | ✅ **Complete** | Interactive ransomware/outage tabletop + R2/GCS WORM + 2-of-2 FIDO2 (`$0`) |
| **Waves 1–7** | Model 1 Split, Cloud Run + Firestore, `@c2pig/*` Packages, CF Access & Onboarding | ✅ **Complete** | `@c2pig/lab-{contracts,shell,runtime}` (`0.2.0`), `0trust-lab-router`, `0trust-lab-template`, `ONBOARDING.md` |

---

## Detailed Sprint Breakdown & Checklist

### ✅ Completed: Foundation & Pillar Elevation (Sprints 1–6)
- [x] **Sprint 1 (`cross-cloud-agent-identity`)**: 13-step OBO sequence diagram, 4 Confused Deputy invariants, verification guide, topics & checkpoint tag.
- [x] **Sprint 2 (`0trust.dev`)**: Portfolio hub README, executive thesis (*"AI Security is an IAM Problem"*), 5-pillar catalog.
- [x] **Sprint 3 (`managed-infrastructure`)**: `modules/aws-gcp-oidc-trust`, `stacks/showcase/cross-cloud-agent-identity`, executable `export-env.sh` contract generator.
- [x] **Sprint 4 (`iam-demo`)**: `scripts/run-e2e-simulation.sh`, merged PAM lab PR #3, verified all 32 integration tests.
- [x] **Sprint 5 (`agent-governance`)**: Declarative JSON policies (`tool-allowlist`, `dlp-classification`, `hitl-thresholds`), Python MCP interceptor, OpenTelemetry traces, 7 passing evals.
- [x] **Sprint 6 (`now-erp-overlay-app`)**: Merged ServiceNow Fluent TypeScript app (`x_ent_erp_ovl`), verified `npm run typecheck && npm run build`, elevated README with SigV4 & HITL invariants.

### ✅ Completed: Hub, Production Hosting & All 9 Standalone Labs (Sprints 7–17)
- [x] **Sprint 7–8 (`0trust.dev` + Lab 2)**: Master Hub SPA, Design System, `/api/admin/reset`, Cloudflare Pages + DNS (`https://0trust.dev`), and Lab 2 (`/agentic-transaction`).
- [x] **Sprint 9 (Lab 1 · `/workforce-journey`)**: SCIM 2.0 JML/SoD, vendored 15m JIT PAM desk, Entra External ID PKCE OIDC, CAEP Universal Logout (`0trust-lab-workforce-journey`).
- [x] **Sprint 10 (Lab 3 · `/secops-resilience`)**: CycloneDX AI-BOM + Sigstore Rekor gate, `CUST-CANARY-999` tripwire, Vertex AI Gemini probe, 3-tier Kill Switch + GCP IAM quarantine (`0trust-lab-secops-resilience`).
- [x] **Sprint 11 (`LabLeaseDO` & Cross-Repo Sync)**: Turnstile `siteverify`, SQLite Durable Object single-session lock (`300s`), `sync-to-hub.yml` ↔ `sync-from-lab.yml`.
- [x] **Sprint 12 (Lab 4 · `/devsecops-gatekeeper`)**: 5-job scanner DAG, real OPA/Rego WASM admission gate (`gatekeeper.wasm`), WebCrypto ECDSA P-256 SLSA verification (`0trust-lab-devsecops-gatekeeper`).
- [x] **Sprint 13 (Lab 5 · `/sase-tunnel`)**: Device posture gate, `cloudflared` outbound-only tunnel model, live Cloudflare Security DoH `1.1.1.2` sinkholing (`0trust-lab-sase-tunnel`).
- [x] **Sprint 14 (Lab 6 · `/secops-soar`)**: Attack telemetry ingestion, Sigma rule matcher, automated SOAR containment (`CAEP` / `WAF` / `Kill Switch`) (`0trust-lab-secops-soar`).
- [x] **Sprint 15 (Lab 7 · `/data-byok`)**: Edge DLP/tokenization, WebCrypto envelope encryption (`AES-GCM-256` + `AES-KW-256`), per-tenant BYOK crypto-shredding (`0trust-lab-data-byok`).
- [x] **Sprint 16 (Lab 8 · `/grc-compliance`)**: Drift injection mapped to BNM RMiT, ISO/IEC 27001:2022 & NIST CSF 2.0, fail-closed `409 EVIDENCE_DRIFT_MISMATCH` (`0trust-lab-grc-compliance`).
- [x] **Sprint 17 (Lab 9 · `/resilience-tabletop`)**: Ransomware/IdP outage tabletop, R2/GCS WORM `403`, 2-of-2 FIDO2 break-glass, deterministic RTO/RPO scorecard (`0trust-lab-resilience-tabletop`).

### ✅ Completed: Platform Consolidation & Developer Onboarding (Waves 1–7)
- [x] **Waves 1–3**: Split all 9 labs into standalone Model 1 repos (`0trust-lab-*`), migrated APIs to zero-idle GCP Cloud Run + Firestore Native (`expireAt` TTL), and deployed `0trust-lab-router` (`lab.0trust.dev`) + Grafana Cloud OTLP.
- [x] **Wave 4–5**: Published `@c2pig/lab-{contracts,shell,runtime}` (`pkg-v0.1.0`) + reusable GitHub Actions workflows, migrated all 9 labs off `sync-lab-shell.mjs`, and pinned Terraform modules (`v1.1.0`) + GCS remote state (`gs://0trust-dev-tfstate`).
- [x] **Wave 6**: Cut over `lab.0trust.dev` Cloudflare Access (`edge-access` + `Okta temp-security-pass`) across all 9 labs and retired `0trust-campus-cleanup` in favor of `0trust-jit-access-cleanup`.
- [x] **Wave 7**: Contracted legacy router aliases (`/api/campus/me`, `/api/resilience/*`, root `/api/state`, `X-Campus-User-*` injection), published `pkg-v0.2.0`, added `scripts/dev-workspace.mjs` + `ONBOARDING.md`, created `c2pig/0trust-lab-template`, documented all 9 labs (`docs/labs/*.md`), and badged the 4 upstream pillars + sample fixture repo.
