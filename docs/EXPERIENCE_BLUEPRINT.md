# 0trust.dev Interactive Experience & Operating Model Blueprint

> **Purpose:** Authoritative UX and operating model for [`0trust.dev`](https://0trust.dev/) and [`lab.0trust.dev`](https://lab.0trust.dev/). Each lab mirrors the real workplace environment where a security control operates—role-play SaaS apps, incident war rooms, policy debuggers, or audit workbenches—unified by 4 shell invariants, a sticky **X-Ray Telemetry Drawer**, and a `$0/mo` serverless operating model.

---

## 1. Universal Experience Invariants

Every lab adapts its main canvas to its domain while sharing 4 lightweight standards:

1. **Capability-First Titles:** Every hub card, header, and CTA leads directly with the security capability (e.g., *Workforce Identity Lifecycle*, *Data Classification, Masking & BYOK Crypto-Shredding*).
2. **4-Phase Cognitive Arc:** Every lab guides learners through **Discovery** (visual mental model or live workplace screen) → **Understanding** (observed risk/friction + Predict–Observe–Explain check) → **Practice** (safe-to-fail decisions, policy patching, or cross-role handoffs) → **Reflection** (personalized decision recap + architecture debrief).
3. **Natural Document Flow:** Pages scroll naturally in standard document flow so all controls stay reachable across desktop and mobile viewports.
4. **Sticky Bottom X-Ray Telemetry Drawer:** A collapsible bottom bar (`position: sticky; bottom: 0`) pairs a live **Security Audit Feed** with **Decoded Proof** (JWT claims, WebCrypto envelopes, W3C `traceparent`, CAEP signals) while keeping the main workspace authentic and unobstructed.
5. **Event-Driven Role Realism (No Self-Inflicted Attack Buttons):** Each seat must only expose actions that persona performs in production. Downstream alerts must be emitted by upstream builder/employee actions (e.g., shipping an unpinned PR automatically streams runtime detections into the SOC queue). For tabletop or network-boundary labs with no upstream builder seat, isolate triggers into an explicit **Client / External Actor** seat—never inside a defender, approver, or auditor console.
6. **Zero Passive KPI Strips & Redundant Stage Boxes:** Avoid 3-card status strips (`Open Detections`, `Admission Posture`, `SLA`) and decorative step boxes that push the workspace down without adding unique controls. Keep at most one compact context/control bar (e.g., `prod: ...` + a policy toggle) so users land directly on the primary workspace.
7. **System-Native, High-Quality Labels Only:** Never invent synthetic "tutorial/security-theater" badges (`ATTESTED`, `Tamper Risk`, `2 OPEN`, `DRIFT WATCH`, `Dual-Custody Standby`) or expose raw query syntax (`status:error`) in UI buttons. Use real tool-native, human-readable states:
   - *CI/CD (GitHub-style):* `Open`, `Checks passed`, `Checks failed`, `Deployed`
   - *Telemetry (Datadog-style):* `Error`, `Warn`, `Info` (levels); `Alert`, `Confirmed`, `Allowed`, `Contained` (statuses)
   - *Policy / Auth:* actual API outcomes (e.g., `403 Forbidden: CISO signature required`)
8. **Wireframe-First Validation:** Before refactoring multi-role screens, validate layout density, progressive flow, and label quality in a lightweight interactive HTML wireframe.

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

### 3.1 Seat-Level Interaction Patterns (By Role Type)

Do not force one layout onto every seat; match the interaction pattern to what the persona actually does:

1. **Observability & Triage Seats** *(SOC, SOAR, DLP alerts, Gateway DNS/Access logs, Drift events)* → **Progressive Disclosure (`Signals → Analyze → Act`)**:
   - Default to a clean, full-width **Signals / Logs Table** (Datadog-style).
   - Clicking a row opens a **right-docked slide-over inspection sidebar** (`Analyze`: event attributes, provenance, triage decision).
   - Confirming a finding transitions the sidebar directly to `Act` (blast-radius containment / playbook execution).
2. **CI/CD & Policy Gatekeeper Seats** *(MLSecOps, DevSecOps)* → **Master-Detail PR / Artifact Queue → Diff & Check Runs → Ship** (GitHub-native, with inline branch policy toggles).
3. **Approval / Break-Glass / HITL Seats** *(CISO, Finance/Manager Approver)* → **Pending Request + Evidence → Sign-Off + Audit Log** (no passive status cards).
4. **Provisioning & Key Custody Seats** *(HR JML, BYOK DPO)* → **Entity / Key State → Lifecycle Action Controls**.

---

## 4. Lab Catalog, Supporting Services & Specs

| Lab Title & Route | Status | Archetype & Workplace Lenses | Built Services & Platform Capabilities | Spec |
| :--- | :---: | :--- | :--- | :--- |
| **Workforce Identity Lifecycle**<br>`/workforce-journey` | **Live** | **A. Multi-Seat Role-Play** *(3 Seats)*:<br>Maya Lin · Finance Ops ↔ Marcus Chen · Finance Manager ↔ Priya Nair · SecOps | Cloud Run APIs (`/api/workforce-journey/{config,login-provision,jit-submit,jit-decision,protected-call,logout,entra/*,pam/*}`), Firestore `kv_state` (`lab1:*`), `@c2pig/lab-{contracts,shell,runtime}`, upstream ref [`c2pig/iam-demo`](https://github.com/c2pig/iam-demo) | [`labs/workforce-journey.md`](labs/workforce-journey.md) |
| **Controlled AI Financial Actions**<br>`/agentic-transaction` | **Live** | **A. Multi-Seat Role-Play** *(3 Seats)* + **C. POE**:<br>Sarah Chen · Sales Ops ↔ Marcus Thorne · AI Sec ↔ Elena Vance · Finance Manager | Cloud Run APIs (`/api/agentic-transaction/{exchange,execute,approve,state}`), Firestore `kv_state` (`lab2:*`), `@c2pig/lab-{contracts,shell,runtime}`, upstream refs `cross-cloud-agent-identity`, `agent-governance`, `now-erp-overlay-app` | [`labs/agentic-transaction.md`](labs/agentic-transaction.md) |
| **AI Supply Chain & Runtime Kill Switch**<br>`/secops-resilience` | **Live** | **B. Incident War Room** + **C. Diagnose & Patch** *(3 Seats)*:<br>Kieran Patel · MLSecOps ↔ Nadia Morales · SOC Lead ↔ Morgan Vance · CISO | Cloud Run APIs (`/api/secops-resilience/{prs,pipeline-runs,create-pr,verify-bom,canary-probe,kill-switch}`), Firestore `kv_state` (`lab3:secops:*`), Vertex AI + GCP IAM quarantine, fixture [`c2pig/0trust-lab3-agent-sample`](https://github.com/c2pig/0trust-lab3-agent-sample) | [`labs/secops-resilience.md`](labs/secops-resilience.md) |
| **DevSecOps & Supply-Chain Gatekeeper**<br>`/devsecops-gatekeeper` | **Live** | **C. Diagnose & Patch** *(2 Seats)*:<br>Jordan Lee · Release Engineer ↔ Sora Takahashi · AppSec Gatekeeper | Cloud Run APIs (`/api/devsecops-gatekeeper/{evaluate-pr,pipeline-runs}`), real OPA/Rego WASM (`gatekeeper.wasm`), WebCrypto ECDSA P-256 SLSA verification, Firestore `kv_state` (`lab4:devsecops:*`) | [`labs/devsecops-gatekeeper.md`](labs/devsecops-gatekeeper.md) |
| **Zero-Trust SASE & Browser-to-Origin Tunnel**<br>`/sase-tunnel` | **Live** | **C. Diagnose & Patch** *(2 Seats)*:<br>Samira Al-Mansoor · Remote Staff ↔ Carlos Mendez · Network Sec | Cloud Run APIs (`/api/sase-tunnel/{health,evaluate-access,dns-resolve}`), live Cloudflare Security DoH (`1.1.1.2`), `cloudflared` tunnel telemetry, Firestore `kv_state` (`lab5:sase:*`) | [`labs/sase-tunnel.md`](labs/sase-tunnel.md) |
| **Live SecOps Detection & Automated SOAR**<br>`/secops-soar` | **Live** | **B. Incident War Room** *(2 Seats)*:<br>Tyler Brooks · Target Identity ↔ Amina Diallo · SOC Tier 2 | Cloud Run APIs (`/api/secops-soar/{ingest,contain}`), Sigma rule matcher, CAEP Universal Logout / WAF / Kill Switch containment, Firestore `kv_state` (`lab6:soar:*`) | [`labs/secops-soar.md`](labs/secops-soar.md) |
| **Data Classification, Masking & BYOK Crypto-Shredding**<br>`/data-byok` | **Live** | **A. Multi-Seat Role-Play** *(3 Seats)*:<br>Mei-Ling Tan · Customer ↔ Devon Park · Data/AI Analyst ↔ Elena Rostova · DPO | Cloud Run API (`/api/data-byok/tokenize`), Browser WebCrypto envelope (`AES-GCM-256` + `AES-KW-256`), Shared-Key `409` blast-radius trap, Firestore `kv_state` (`lab7:byok:*`) | [`labs/data-byok.md`](labs/data-byok.md) |
| **Continuous Compliance & BNM RMiT / ISO 27001 Mapper**<br>`/grc-compliance` | **Live** | **D. Audit & Drift Investigation** *(2 Seats)*:<br>Rohan Verma · Cloud Engineer ↔ Claire Dubois · GRC Auditor | Cloud Run APIs (`/api/grc-compliance/{posture,verify}`), fail-closed `409 EVIDENCE_DRIFT_MISMATCH` gate across BNM RMiT, ISO/IEC 27001:2022 & NIST CSF 2.0, Firestore `kv_state` (`lab8:grc:*`) | [`labs/grc-compliance.md`](labs/grc-compliance.md) |
| **Chaos & Cyber Resilience Tabletop Simulator**<br>`/resilience-tabletop` | **Live** | **B. Incident War Room** *(2 Seats)*:<br>Alex Rivera · SRE ↔ Morgan Vance · CISO | Cloud Run API (`/api/resilience-tabletop/probe-delete`), R2/GCS WORM `403 ObjectLockComplianceViolation`, 2-of-2 FIDO2 break-glass quorum, deterministic RTO/RPO SLA scorecard, Firestore `kv_state` (`lab9:resilience:*`) | [`labs/resilience-tabletop.md`](labs/resilience-tabletop.md) |

### 4.1 Shared Cross-Lab Platform Capabilities

1. **`@c2pig/lab-shell` (`packages/lab-shell/`):** Published npm package exporting `LabLeaseGuard`, `RoleSwitcherBar`, `XRayTelemetryDrawer`, `LabBriefModal`, `useVerifiedUser` (`/api/auth/me`), `ds/*` design-system primitives, `createLabViteConfig`, and shared CSS tokens (`@c2pig/lab-shell/styles.css`).
2. **`@c2pig/lab-runtime` (`packages/lab-runtime/`):** Published npm package exporting `createBaseLabApp`, `startLabServer`, `FirestoreStateStore` / `MemoryStateStore`, `resolvePublicOrigin`, `resolveVerifiedUserFromHeaders` (`X-Verified-User-*`), OTLP telemetry/redaction middleware, and `@c2pig/lab-runtime/testing`.
3. **`@c2pig/lab-contracts` (`packages/lab-contracts/`):** Published npm package exporting `LIVE_LAB_MANIFESTS` (`LabManifest`, `isLabPublic`, `resolveLabTargetUrl`) and shared ecosystem contracts.
4. **Edge Router & Lease Gate (`0trust-lab-router`):** Cloudflare Worker routing `lab.0trust.dev/<slug>/*` → `*.pages.dev` and `/api/<slug>/*` → `*.run.app`, enforcing Cloudflare Access JWTs, Turnstile `siteverify`, SQLite Durable Object `LabLeaseDO` (`300s` single-session lock), and 2-hop W3C `traceparent` + OTLP export.

---

## 5. Operating Model & `$0/mo` Guardrails

For full Cloudflare Edge, Cloud Run, Firestore, Terraform, and CI/CD diagrams, see [`docs/ARCHITECTURE.md`](ARCHITECTURE.md). Execution milestones live in [`docs/BUILD_PLAN.md`](BUILD_PLAN.md).

### 5.1 Execution Modes & State Hygiene
- **Guided Sandbox (Default · `$0.00`):** Runs immediately in-browser and on Cloudflare Edge / zero-idle Cloud Run with `crypto.subtle` WebCrypto and deterministic advisories.
- **Edge & Lease Controls:** `lab.0trust.dev` gates labs via Cloudflare Access (`Okta temp-security-pass`, 12h auto-cleanup via `0trust-jit-access-cleanup`) plus Cloudflare Turnstile and `LabLeaseDO` (`300s` cap, `25` calls/lease, `200` calls/day).
- **Stateful Hygiene:** Per-visitor sandbox state is isolated in Firestore Native (`expireAt` `1h TTL`), reset weekly via `weekly-reset.yml` (`POST /api/admin/reset`, Sunday `00:00 UTC`), and resettable on demand via `Reset`.

### 5.2 Free-Tier Stack & Security Guardrails

| Concern | Implementation & Guardrail | Cost |
| :--- | :--- | :---: |
| **Hosting, Edge APIs & State** | Cloudflare Pages (static SPAs) + `0trust-lab-router` Worker + zero-idle GCP Cloud Run (`min=0`) + Firestore Native (`1h TTL`) | **$0.00** |
| **Cryptography & Identity** | Browser/Edge WebCrypto (`crypto.subtle`) + Entra External ID / Okta (`temp-security-pass`) + 12h cleanup cron | **$0.00** |
| **Cost & Abuse Protection** | Turnstile + `LabLeaseDO` single-session lock + `200/day` quota + `X-Lab-Router-Secret` fail-closed `403` | **$0.00** |
| **Secret & Input Hygiene** | Server-side Secret Manager / Workers Secrets, GitHub Actions WIF OIDC (zero static keys), strict enum/64 KB request guards | **$0.00** |
