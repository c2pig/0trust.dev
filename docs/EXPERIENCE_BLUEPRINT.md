# 0trust.dev Interactive Experience & Operating Model Blueprint

> **Purpose:** Authoritative UX and operating model for [`0trust.dev`](https://0trust.dev/) and [`lab.0trust.dev`](https://lab.0trust.dev/). Each lab mirrors the real workplace environment where a security control operates—role-play SaaS apps, incident war rooms, policy debuggers, or audit workbenches—unified by 4 shell invariants, a sticky **X-Ray Telemetry Drawer**, and a `$0/mo` serverless operating model.

---

## 1. Universal Experience Invariants

Every lab adapts its main canvas to its domain while sharing 4 lightweight standards:

1. **Capability-First Titles:** Every hub card, header, and CTA leads directly with the security capability (e.g., *Workforce Identity Lifecycle*, *Data Classification, Masking & BYOK Crypto-Shredding*).
2. **4-Phase Cognitive Arc:** Every lab guides learners through **Discovery** (visual mental model or live workplace screen) → **Understanding** (observed risk/friction + Predict–Observe–Explain check) → **Practice** (safe-to-fail decisions, policy patching, or cross-role handoffs) → **Reflection** (personalized decision recap + architecture debrief).
3. **Natural Document Flow:** Pages scroll naturally in standard document flow so all controls stay reachable across desktop and mobile viewports.
4. **Sticky Bottom X-Ray Telemetry Drawer:** A collapsible bottom bar (`position: sticky; bottom: 0`) pairs a live **Security Audit Feed** with **Decoded Proof** (JWT claims, WebCrypto envelopes, W3C `traceparent`, CAEP signals) while keeping the main workspace authentic and unobstructed.

---

## 2. Adaptive Lab Shell

```text
┌──────────────────────────────────────────────────────────────────────────────────────────┐
│ [← All Labs]  <Capability-First Title>         [Milestones / Mode]             [↺ Reset] │
├──────────────────────────────────────────────────────────────────────────────────────────┤
│ ADAPTIVE NAVIGATION (Role Switcher w/ Live Badges  |  War-Room Status  |  POE Stepper)   │
├──────────────────────────────────────────────────────────────────────────────────────────┤
│                                                                                          │
│  ADAPTIVE WORKPLACE CANVAS (Normal Document Flow — tailored to Archetypes A–D)           │
│  • Archetype A: Realistic SaaS app per seat (ERP / Access Hub / Approval Inbox / SecOps) │
│  • Archetype B: Blast-Radius Map + Containment Controls + Out-of-Band Co-Signer          │
│  • Archetype C: Predict-Observe-Explain + Telemetry Hunt + Structured Policy Patcher     │
│  • Archetype D: Config Drift Injector + Regulatory Clause Evidence Workbench             │
│                                                                                          │
├──────────────────────────────────────────────────────────────────────────────────────────┤
│ STICKY BOTTOM X-RAY TELEMETRY DRAWER (Collapsed 1-line ticker; expands in-flow)          │
│ [Security Audit Feed]  [Live Decoded Proof: JWT / WebCrypto / W3C traceparent / CAEP]    │
└──────────────────────────────────────────────────────────────────────────────────────────┘
```

---

## 3. Experience Archetypes (A–D)

Every lab adopts the primary archetype that matches the real-world security workflow it teaches:

| Archetype | Core UX Pattern | Best Fit | Active Decision Mechanics |
| :--- | :--- | :--- | :--- |
| **A. Multi-Seat Role-Play**<br>*("Switch Seats at Work")* | Top **Role Switcher** (`2–3` personas) with live inbox/alert badges (`● 1 Pending`, `● 1 Alert`, `Revoked`). Each seat renders that persona's daily SaaS app. | Workflows with **handoffs, approvals, or trust boundaries between multiple humans**. | In-app `403` access walls, SoD checks in request forms, manager permanent-admin temptation, cross-seat live countdowns. |
| **B. Incident War Room**<br>*("Crisis & Containment")* | Live **Blast-Radius / Risk Map** + **RTO/RPO or Millisecond Containment Clock**, paired with an optional **2nd Out-of-Band Co-Signer Seat**. | Time-critical **ransomware recovery, IdP outages, or runtime kill-switch** containment. | WORM immutability probes, 2-of-2 FIDO2 dual-custody co-signing, quantitative RTO/RPO SLA scoring. |
| **C. Diagnose & Patch**<br>*("Broken-Policy / POE Lab")* | **Predict → Observe → Explain (POE)** gate + **Telemetry Hunt** + **Structured Policy Patcher** (rule clauses, claim checks, thresholds). | Engineering workflows centered on **spotting and fixing subtle misconfigurations**. | Hypothesis before execution, clicking the smoking-gun trace line to unlock edits, security vs. business-SLA trade-offs. |
| **D. Audit & Drift Investigation**<br>*("Evidence Workbench")* | **2-Seat Drift ↔ Auditor Lens** (`Cloud Engineer` introduces drift ↔ `Auditor` inspects mapped regulatory clauses). | **GRC** workflows linking live posture signals to regulatory evidence. | Live drift injection, clause-to-evidence verification across BNM RMiT, ISO 27001, and NIST CSF 2.0. |

---

## 4. Lab Catalog, Supporting Services & Capability Gaps

| Lab Title & Route | Status | Archetype & Workplace Lenses | Built Services & Platform Capabilities | Current Gaps to Build |
| :--- | :---: | :--- | :--- | :--- |
| **Workforce Identity Lifecycle**<br>`/workforce-journey` | **Live** | **A. Multi-Seat Role-Play** *(3 Seats)*:<br>Maya Lin · Finance Ops (*FinCore Treasury ERP + Access Hub*) ↔ Marcus Chen · Finance Manager (*AccessGuard Approval Inbox*) ↔ Priya Nair · SecOps (*Identity Threat Console*) | Edge APIs (`functions/api/workforce-journey/{config, login-provision, jit-submit, jit-decision, request-jit, protected-call, logout}.ts`), `workforceJourneyClient.ts` fallback, `idpAdapter.ts`, `workforceJourneyCrypto.ts`, `_middleware.ts`, `STATE_KV` (`lab1:dir`, `lab1:jit-req`, `lab1:revoked`), `RoleSwitcherBar.tsx`, `XRayTelemetryDrawer.tsx`, `c2pig/iam-demo` | Optional live Entra External ID OAuth secret provisioning (`ENTRA_EXT_*` / `PAM_API_*` env config). |
| **Controlled AI Financial Actions**<br>`/agentic-transaction` · [Spec](labs/agentic-transaction.md) | **Live** | **A. Multi-Seat Role-Play** *(3 Seats)* + **C. POE**:<br>Sarah Chen · Sales Ops (*CRM + AI Copilot*) ↔ Marcus Thorne · AI Sec (*MCP Console + POE Gate*) ↔ Elena Vance · Finance Manager (*Approval Queue*) | Edge APIs (`functions/api/agentic-transaction/{exchange, execute, approve, _shared}.ts`), `simulationEngine.ts` fallback, `ecosystemContracts.ts`, `STATE_KV` (`lab2:agentic`, `lab2:cap` `100/day`), `RoleSwitcherBar.tsx`, `XRayTelemetryDrawer.tsx`, `cross-cloud-agent-identity`, `agent-governance`, `now-erp-overlay-app` | Optional live AWS STS / Bedrock SigV4 cloud invocation behind Turnstile + `lab2:cap` daily circuit breaker. |
| **Data Classification, Masking & BYOK Crypto-Shredding**<br>`/data-byok` · [Spec](labs/data-byok.md) | **Live** | **A. Multi-Seat Role-Play** *(3 Seats)*:<br>Mei-Ling Tan · Customer (*KYC & Privacy*) ↔ Devon Park · Data/AI Analyst (*BI/LLM Workbench*) ↔ Elena Rostova · DPO (*KMS Console*) | Edge API (`functions/api/data-byok/tokenize.ts`), Browser WebCrypto engine (`dataByokEngine.ts`: AES-GCM-256, AES-KW wrap/unwrap, SHA-256 tokenization, Shared-Key blast-radius trap), `dataByokContract.ts`, `STATE_KV` (`lab7:byok`), `RoleSwitcherBar.tsx`, `XRayTelemetryDrawer.tsx` | Optional Cloudflare D1 persistent multi-tenant ciphertext table alongside `STATE_KV`. |
| **Chaos & Cyber Resilience Tabletop Simulator**<br>`/resilience-tabletop` · [Spec](labs/resilience-tabletop.md) | **Live** | **B. Incident War Room** *(2-Seat Hybrid)*:<br>Alex Rivera · SRE (*Failover War Room*) ↔ Morgan Vance · CISO (*Out-of-Band FIDO2 Co-Signer*) | Edge API (`functions/api/resilience/probe-delete.ts`), `resilienceTabletopEngine.ts` fallback, `resilienceContract.ts` (R2 WORM compliance lock, vulnerable Stage 2 traps, Warm-Standby quorum, 2-of-2 FIDO2 Break-Glass, sorted RTO/RPO timeline), `STATE_KV` (`lab9:resilience`), `RoleSwitcherBar.tsx`, `XRayTelemetryDrawer.tsx` | Optional live Cloudflare R2 Object Lock bucket binding for real WORM bucket probes. |
| **AI Supply Chain & Runtime Kill Switch**<br>`/secops-resilience` | Planned | **B. Incident War Room** + **C. Diagnose & Patch**:<br>AI-BOM/Cosign Gate + Canary Tripwire + 3-Tier Kill Switchboard | `agent-governance` (canary rules & policies), `_middleware.ts` | Page UI, AI-BOM/Cosign verifier, Canary simulator (`CUST-CANARY-999`), 3-Tier Kill Switch Edge API (`STATE_KV`). |
| **DevSecOps & Supply-Chain Gatekeeper**<br>`/devsecops-gatekeeper` | Planned | **C. Diagnose & Patch** *(2 Seats)*:<br>Developer (*GitHub PR*) ↔ Platform Security (*OPA/Cosign Gate*) | GitHub Actions OIDC conventions | Page UI, Syft/Cosign/OPA-Rego evaluator (WASM or Worker), D1 attestation store. |
| **Zero-Trust SASE & Browser-to-Origin Tunnel**<br>`/sase-tunnel` | Planned | **C. Diagnose & Patch** *(2 Seats)*:<br>Remote Employee (*Unmanaged vs. Managed Laptop*) ↔ Network Admin (*CF Access/DNS*) | `managed-infrastructure` Cloudflare zone stack | Page UI, Cloudflare Access + Tunnel + Gateway DNS Terraform module, Worker DNS policy-trace API. |
| **Live SecOps Detection & Automated SOAR**<br>`/secops-soar` | Planned | **B. Incident War Room** *(2 Seats)*:<br>Compromised User ↔ SOC Analyst (*SIEM Queue + SOAR Playbook*) | `_middleware.ts` tracing, `/api/workforce-journey/logout` (CAEP) | Page UI, Sigma rule matcher, Workers Logs/D1 incident store, SOAR containment webhook router (WAF + CAEP). |
| **Continuous Compliance & BNM RMiT / ISO 27001 Mapper**<br>`/grc-compliance` | Planned | **D. Audit & Drift Investigation** *(2 Seats)*:<br>Cloud Engineer (*Drift Injector*) ↔ Auditor (*Regulatory Evidence Portal*) | `diagram-check.yml`, `ecosystemContracts.ts` | Page UI, posture ingestion Worker + D1 evidence store, BNM RMiT / ISO 27001 / NIST CSF 2.0 control dataset. |

### 4.1 Shared Cross-Lab Platform Capabilities

1. **`XRayTelemetryDrawer` (`src/components/XRayTelemetryDrawer.tsx`):** **Built** (live across `/workforce-journey`, `/agentic-transaction`, `/data-byok`, and `/resilience-tabletop`). Unified sticky-bottom drawer (`Security Audit Feed` + `Live Decoded Proof` with clickable audit rows), replacing `ObservabilityBar.tsx` and per-page sidebars.
2. **`RoleSwitcherBar` (`src/components/RoleSwitcherBar.tsx`):** **Built** (live across `/workforce-journey`, `/agentic-transaction`, `/data-byok`, and `/resilience-tabletop`). Reusable 2–3 seat switcher with live notification badges and compact `<768px` layout for Archetypes A, B, and D.
3. **Live Cloud Circuit Breaker (`functions/api/_middleware.ts` + `STATE_KV`):** Cloudflare Turnstile + `100 calls/day` global cap gating live AWS/Entra/Bedrock calls.
4. **Shared Cloudflare D1 Store (`infra/terraform/`):** Free-tier D1 database alongside `STATE_KV` for persisted ciphertexts, attestations, SOC incidents, and GRC evidence.

---

## 5. Operating Model & `$0/mo` Guardrails

For full Cloudflare Pages, KV, Terraform, and CI/CD diagrams, see [`docs/ARCHITECTURE.md`](ARCHITECTURE.md). Execution sprints live in [`docs/BUILD_PLAN.md`](BUILD_PLAN.md).

### 5.1 Execution Modes & State Hygiene
- **Guided Sandbox (Default · `$0.00`):** Runs immediately in-browser and on Cloudflare Edge with `crypto.subtle` WebCrypto and deterministic advisories.
- **Live Cloud Mode (Opt-In):** Protected by Cloudflare Turnstile and a `100 calls/day` Edge KV cap before invoking live cloud/IdP endpoints.
- **Stateful Hygiene:** Per-visitor sandbox state is isolated (`1h TTL`), reset weekly via `weekly-reset.yml` (`POST /api/admin/reset`, Sunday `00:00 UTC`), and resettable on demand via `↺ Reset`.

### 5.2 Free-Tier Stack & Security Guardrails

| Concern | Implementation & Guardrail | Cost |
| :--- | :--- | :---: |
| **Hosting, Edge APIs & State** | Cloudflare Pages + Pages Functions (`functions/api/`) + Workers KV (`STATE_KV`) + D1 | **$0.00** |
| **Cryptography & Identity** | Browser/Edge WebCrypto (`crypto.subtle`) + Entra ID / Auth0 free tiers with fixed synthetic personas | **$0.00** |
| **Cost & Abuse Protection** | Sandbox-first default, Turnstile + `100/day` KV circuit breaker, AWS Lambda concurrency cap (`2`) + `$5` budget alert | **$0.00 – $0.50** |
| **Secret & Input Hygiene** | Server-side Edge secrets only, GitHub Actions OIDC (zero static cloud keys), strict enum/template inputs | **$0.00** |
