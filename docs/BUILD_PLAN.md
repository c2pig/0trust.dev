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
| **Sprint 11** | Live Cloud Mode (`☁️ Live Cloud`) & Cross-Repo Contract Sync | 📋 **Planned** | Cloudflare Turnstile + Edge KV 100/day circuit breaker + `repository_dispatch` |
| **Sprint 12** | **Lab 4**: DevSecOps & Supply-Chain Gatekeeper (`/devsecops-gatekeeper`) | ✅ **Complete** | SBOM (Syft) + SAST/IaC scan + Sigstore Cosign + OPA/Rego admission gate (`0trust-lab-devsecops-gatekeeper`) |
| **Sprint 13** | **Lab 5**: Zero-Trust SASE & Browser-to-Origin Tunnel (`/sase-tunnel`) | ✅ **Complete** | Cloudflare Access + Tunnel + Gateway DNS filtering (`0trust-lab-sase-tunnel`) |
| **Sprint 14** | **Lab 6**: Live SecOps Detection & Automated SOAR Playbook (`/secops-soar`) | ✅ **Complete** | Sigma detection + Workers Logs/KV + CAEP/WAF containment (`0trust-lab-secops-soar`) |
| **Sprint 15** | **Lab 7**: Data Classification, Masking & BYOK Crypto-Shredding (`/data-byok`) | ✅ **Complete** | Edge DLP/Tokenization + WebCrypto envelope encryption + Tenant key revocation (`$0`) |
| **Sprint 16** | **Lab 8**: Continuous Compliance & BNM RMiT / ISO 27001 Mapper (`/grc-compliance`) | ✅ **Complete** | Automated posture checks mapped to BNM RMiT, NIST CSF 2.0 & ISO 27001 (`0trust-lab-grc-compliance`) |
| **Sprint 17** | **Lab 9**: Chaos & Cyber Resilience Tabletop Simulator (`/resilience-tabletop`) | ✅ **Complete** | Interactive ransomware/outage tabletop + R2 Object Lock + RTO/RPO scoring (`$0`) |

---

## Detailed Sprint Breakdown & Checklist

### ✅ Completed: Foundation & Pillar Elevation (Sprints 1–6)
- [x] **Sprint 1 (`cross-cloud-agent-identity`)**: 13-step OBO sequence diagram, 4 Confused Deputy invariants, verification guide, topics & checkpoint tag.
- [x] **Sprint 2 (`0trust.dev`)**: Portfolio hub README, executive thesis (*"AI Security is an IAM Problem"*), 5-pillar catalog.
- [x] **Sprint 3 (`managed-infrastructure`)**: `modules/aws-gcp-oidc-trust`, `stacks/showcase/cross-cloud-agent-identity`, executable `export-env.sh` contract generator.
- [x] **Sprint 4 (`iam-demo`)**: `scripts/run-e2e-simulation.sh`, merged PAM lab PR #3, verified all 32 integration tests.
- [x] **Sprint 5 (`agent-governance`)**: Declarative JSON policies (`tool-allowlist`, `dlp-classification`, `hitl-thresholds`), Python MCP interceptor, OpenTelemetry traces, 7 passing evals.
- [x] **Sprint 6 (`now-erp-overlay-app`)**: Merged ServiceNow Fluent TypeScript app (`x_ent_erp_ovl`), verified `npm run typecheck && npm run build`, elevated README with SigV4 & HITL invariants.

### ✅ Completed: Sprint 7 — `0trust.dev` Web App & Value Stream 1
- [x] Consolidated 9 security capabilities into **3 End-to-End Value Streams** in [`docs/EXPERIENCE_BLUEPRINT.md`](EXPERIENCE_BLUEPRINT.md).
- [x] Scaffolded Vite + React + TypeScript application in `0trust.dev` with Vanilla CSS dark-mode engineering design system ([`src/index.css`](../src/index.css)).
- [x] Built Master Portfolio Hub (`HomePage.tsx`) with Value-Stream cards, 9-repo catalog, and Operating Model & IaC Contract Modal (`InfraContractModal.tsx`).
- [x] Built **Value Stream 1: Autonomous Agent Transaction (`/#/agentic-transaction`)** uniting:
  - Stage 1: Okta ID-JAG (`oauth-id-jag+jwt`) + GCP $\leftrightarrow$ AWS OBO token exchange + 3 Confused Deputy attacks.
  - Stage 2: MCP Policy Interceptor synced with `agent-governance/policies/*.json` + RBAC/DLP/HITL tests.
  - Stage 3: ServiceNow Order-to-Cash 5-stage workspace + AWS SigV4 Bedrock audit + authenticated callback release gate + dual `sys_audit` & `x_ent_erp_ovl_audit_events` trails.
- [x] Added GitHub Actions CI/CD ([`deploy.yml`](../.github/workflows/deploy.yml)) and Sunday `00:00 UTC` weekly reset workflow ([`weekly-reset.yml`](../.github/workflows/weekly-reset.yml)).

---

### ✅ Completed: Sprint 8 — Production Hosting & `0trust.dev` Domain Cutover
- [x] **Application IaC (`infra/terraform/`)**: Created `cloudflare/cloudflare (~> 5.0)` stack provisioning `cloudflare_workers_kv_namespace` (`STATE_KV`), `cloudflare_pages_project` (`0trust-dev`), `cloudflare_pages_domain` (`0trust.dev` & `www.0trust.dev`), and proxied `cloudflare_dns_record` CNAMEs.
- [x] **Edge State & Weekly Reset API (`functions/api/`)**: Created `functions/api/state.ts` (session-isolated KV persistence, `1h TTL`) and `functions/api/admin/reset.ts` (constant-time `RESET_WEBHOOK_SECRET` verification).
- [x] **CI/CD & Cron Pipelines (`.github/workflows/`)**: Configured `deploy.yml` (`cloudflare/wrangler-action@v3` Direct Upload), `weekly-reset.yml` (Sunday `00:00 UTC` webhook call), and `terraform.yml` (`plan`/`apply`/`destroy` with state artifact persistence).
- [x] **Live Cloud Apply & Cutover**: Provisioned all 6 Cloudflare resources ([Run #44339578916](https://github.com/c2pig/0trust.dev/actions/runs/44339578916)) and deployed production bundle to **`https://0trust.dev`** ([Run #44339636621](https://github.com/c2pig/0trust.dev/actions/runs/44339636621)).

---

### 📋 Sprint 9: Value Stream 2 — Workforce-to-Edge Zero Trust (`/workforce-journey`)
- [ ] **Stage 1 (`iam-demo`)**: Interactive SCIM 2.0 Joiner/Mover/Leaver stepper for *Sarah*, Segregation of Duties (SoD) check, and 15-minute `pam-api` JIT elevation countdown.
- [ ] **Stage 2 (`Cloudflare One`)**: WARP device posture gate, Shadow AI file upload block (`q4-M&A-forecast.xlsx`), inline GenAI prompt DLP (`AKIA...` / SSN), and API CASB misconfiguration scanner with Terraform remediation HCL.
- [ ] **Stage 3 (`Okta for Security`)**: OpenID Shared Signals (`SSF / CAEP`) event injector, real-time Entity Risk gauge (`LOW` $\to$ `CRITICAL`), and Universal Logout cascade revocation across Salesforce, AWS, and internal apps.

---

### 📋 Sprint 10: Value Stream 3 — AI Supply Chain & Runtime Kill Switch (`/secops-resilience`)
- [ ] **Stage 1 (Path-to-Production Gate)**: Interactive 5-gate pipeline (Signed Commit $\to$ Lockfile & **CycloneDX AI-BOM** pinning model ID + system prompt SHA-256 + MCP tool schema $\to$ Ephemeral OIDC Build $\to$ SLSA L3 / Sigstore Cosign $\to$ Runtime Admission Controller).
- [ ] **Stage 2 (Runtime Compromise Tripwires)**: Indirect prompt injection via poisoned support ticket hitting canary record `CUST-CANARY-999`, plus runaway cost-loop velocity detector.
- [ ] **Stage 3 (3-Tier Agentic Kill Switch)**: Tactile emergency containment switchboard (Tier 1: Surgical MCP Tool Freeze, Tier 2: Identity Quarantine & AWS IAM `Deny *`, Tier 3: Global Fleet Circuit Breaker) with millisecond cascade log.

---

### 📋 Sprint 11: Live Cloud Mode & Cross-Repo Contract Automation
- [ ] Implement **Cloudflare Turnstile** + Edge KV daily circuit breaker (`100 live calls/day` cap, falling back gracefully to `$0` Guided Sandbox).
- [ ] Add `repository_dispatch` triggers in `managed-infrastructure`, `agent-governance`, `iam-demo`, and `now-erp-overlay-app` so policy/schema updates automatically sync contracts into `0trust.dev`.
- [ ] Add **GitHub Profile Pinning** across the top 6 repositories (`0trust.dev`, `cross-cloud-agent-identity`, `agent-governance`, `now-erp-overlay-app`, `managed-infrastructure`, `attack-vector-navigator`).

---

### 📋 Sprint 12: Lab 4 — DevSecOps & Supply-Chain Gatekeeper (`/devsecops-gatekeeper`)
> *Domains: DevSecOps & Pipeline Security (#11) · Application Security (#5) · Security Architecture Governance (#14) — Cost: `$0`*
- [ ] **Stage 1 (PR Security Gate Simulation)**: Interactive "Deploy PR" runner comparing clean vs. poisoned dependency, leaked secret, and unpinned GitHub Action scenarios.
- [ ] **Stage 2 (SBOM & Keyless Attestation)**: Generate CycloneDX/SPDX SBOM via **Syft**, scan via **Gitleaks / Semgrep / Trivy / Checkov**, and sign artifacts keyless via **Sigstore Cosign** (OIDC).
- [ ] **Stage 3 (Policy-as-Code Admission)**: Evaluate **OPA/Rego** admission gate before deploy, persisting attestation & gate results in Cloudflare Worker + D1 (free tier).

---

### 📋 Sprint 13: Lab 5 — Zero-Trust SASE & Browser-to-Origin Tunnel (`/sase-tunnel`)
> *Domains: Network Security Architecture (#3) · Zero Trust Architecture (#2) · Infrastructure & Endpoint Security (#7) — Cost: `$0`*
- [ ] **Stage 1 (Identity-Aware Access)**: Route private internal app access through **Cloudflare Access + Cloudflare Tunnel** (free tier up to 50 users), contrasting compliant Okta/Auth0 + managed posture vs. unmanaged device blocks.
- [ ] **Stage 2 (DNS Security & Egress Filtering)**: Interactive **Cloudflare Gateway DNS** policy toggle blocking simulated C2 and data-exfiltration domains at the edge with live policy-evaluation trace.

---

### 📋 Sprint 14: Lab 6 — Live SecOps Detection & Automated SOAR Playbook (`/secops-soar`)
> *Domains: Security Operations (#8) · Vulnerability & Threat Management (#9) · Business Continuity & Resilience (#13) — Cost: `$0`*
- [ ] **Stage 1 (Attack Telemetry)**: One-click attack simulations (credential stuffing, impossible travel, public bucket misconfig + canary token trigger) streaming into **Workers Logs / D1 / Queues**.
- [ ] **Stage 2 (Detection & SOAR Containment)**: Match **Sigma-style** detection rules, auto-create an incident, and fire containment webhooks (Auth0/Okta session revocation, Cloudflare WAF IP/ASN block, and Lab 3 Kill Switch integration).
- [ ] **Stage 3 (Post-Incident Timeline)**: Auto-generate a structured incident timeline for tabletop and resilience review.

---

### ✅ Sprint 15: Lab 7 — Data Classification, Masking & BYOK Crypto-Shredding (`/data-byok`)
> *Domains: Data Security Architecture (#6) · Application Security (#5) — Cost: `$0` (or `~$1/mo` optional AWS KMS CMK)*
- [x] **Stage 1 (Edge DLP & Tokenization)**: Classify and mask/tokenize PII/PCI payloads (NRIC/SSN, credit cards, sensitive prompt data) in a Cloudflare Worker before storage or LLM inference.
- [x] **Stage 2 (Envelope Encryption & Crypto-Shredding)**: Encrypt records with **WebCrypto API** (DEK wrapped by tenant KEK in D1/KV); provide a **"Revoke Tenant Key"** action proving immediate cryptographic unreadable state.

---

### 📋 Sprint 16: Lab 8 — Continuous Compliance & BNM RMiT / ISO 27001 Mapper (`/grc-compliance`)
> *Domains: Governance, Risk & Compliance (#10) · Cloud Security Architecture (#4) · Security Architecture Governance (#14) — Cost: `$0`*
- [ ] **Stage 1 (Live Posture Ingestion)**: Collect automated checks from GitHub Actions (`Prowler` / `Steampipe` / `diagram-check` / IAM & DLP states across Labs 1–7) into Cloudflare Worker + D1.
- [ ] **Stage 2 (Regulatory Control Mapping)**: Map posture signals to **BNM RMiT**, **NIST CSF 2.0**, and **ISO 27001** clauses with live **Pass / Drift / Evidence Link** status and an interactive drift-injection toggle.

---

### ✅ Sprint 17: Lab 9 — Chaos & Cyber Resilience Tabletop Simulator (`/resilience-tabletop`)
> *Domains: Business Continuity & Resilience (#13) · Security Operations (#8) · Network Security Architecture (#3) — Cost: `$0`*
- [x] **Stage 1 (Crisis Scenario Runner)**: Interactive tabletop scenarios (*Ransomware encrypts primary DB*, *Primary Cloud Region / IdP outage*) on `0trust.dev`.
- [x] **Stage 2 (Immutability & RTO/RPO Scoring)**: Model **Cloudflare R2 Object Lock** immutable restore vs. warm standby failover and break-glass access without IdP, calculating live **RTO/RPO** outcomes.
