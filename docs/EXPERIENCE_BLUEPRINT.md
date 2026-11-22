# 0trust.dev Interactive Experience & Operating Model Blueprint

> **Purpose:** Single authoritative Experience Design & Operating Model record for [`0trust.dev`](https://0trust.dev/) and [`lab.0trust.dev`](https://lab.0trust.dev/). Rather than forcing every security topic into one rigid CISO test harness, `0trust.dev` uses an **Adaptive Learning Experience Model**: each lab adopts the interaction archetype that best mirrors reality (multi-role workplace apps, incident war rooms, broken-policy debugging, or audit workbenches), unified by a lightweight `$0/mo` operating model and a universal **X-Ray Telemetry Drawer**.

---

## 1. Adaptive Experience Philosophy & Universal Invariants

Traditional security labs suffer from two failure modes:
1. **CISO-Harness Bias:** Abstract `Stage 1 → Stage 2 → Stage 3` control panels feel disconnected from the real enterprise apps (ERP, Access Portal, Manager Inbox, IDE/PR, War Room) where security friction actually occurs.
2. **Passive `click-wait-see`:** Pre-configured happy paths or single `ON/OFF` toggles let learners collect green checkmarks without understanding *why* a control exists or *how* it behaves under attack.

### 4 Lightweight Universal Invariants (Consistent Across All Labs)

Every lab adapts its main canvas to its domain, while sharing only **4 non-negotiable shell invariants**:

1. **Title-Only Naming (No `Lab N:` Prefix):** Lead directly with descriptive capability titles across the hub, headers, and CTAs (e.g., *Workforce Identity Lifecycle*, *Data Classification, Masking & BYOK Crypto-Shredding*).
2. **4-Phase Cognitive Learning Arc:** Every lab guides the learner through:
   - **Acquiring / Discovery** *(Visual mental model or realistic workplace screen—not a prose wall)*
   - **Processing / Understanding** *(Observe real risk/friction + Predict–Observe–Explain or micro-check)*
   - **Practicing / Applying** *(Safe-to-fail decisions, broken-policy patching, or cross-role handoffs—never auto-passing defaults)*
   - **Reflecting / Evaluating** *(Personalized mistake-to-fix recap + architecture debrief)*
3. **Normal Document Scroll:** Never trap controls or buttons inside viewport-locked `height: 100dvh; overflow: hidden` containers.
4. **Unified Sticky Bottom X-Ray Telemetry Drawer:** Keep the main viewport 100% authentic to the workplace scenario, while tucking **Security Audit Feed** + **Live Decoded Proof** (JWT claims, WebCrypto envelopes, W3C `traceparent`, CAEP signals) into a collapsible bottom bar (`position: sticky; bottom: 0`) that never blocks buttons.

---

## 2. Learning Experience Taxonomy (4 Adaptive Archetypes)

Instead of one rigid template, every lab selects its **Primary Experience Archetype** (and optional secondary mechanic) based on the real-world security problem it teaches:

| Archetype | Core UX Pattern | Best Used When… | Anti-`click-wait-see` Mechanics |
| :--- | :--- | :--- | :--- |
| **A. Multi-Seat Role-Play**<br>*("Switch Seats at Work")* | Top **Role Switcher** (`2–3` personas) with live inbox/alert notification badges (`● 1 Pending`, `● 1 Alert`, `Revoked`). Each seat renders that persona's actual daily SaaS app. | Security governs **handoffs, approvals, or trust boundaries between multiple humans** (requester, manager, analyst, customer, SecOps). | Real in-app `403` access walls, SoD traps in request forms, manager "Grant Permanent Admin" temptation, live cross-seat countdowns. |
| **B. Incident War Room**<br>*("Crisis & Containment")* | Live **Blast-Radius / Risk Map** + **RTO/RPO or Millisecond Containment Clock**, optionally paired with a **2nd Out-of-Band Co-Signer Seat** (e.g., 2-of-2 FIDO2 Break-Glass). | Time-critical **ransomware recovery, IdP outages, or runtime kill-switch** scenarios where urgency and containment speed dominate. | Fail-closed immutability attacks, solo-bypass denials requiring dual-custody co-signing, quantitative RTO/RPO SLA scoring. |
| **C. Diagnose & Patch**<br>*("Broken-Policy / POE Lab")* | **Predict → Observe → Explain (POE)** gate + **Telemetry/Diff Hunt** + **Policy/Config Patcher** (selects/rules—not binary `ON/OFF` switches). | Core engineering skill is **spotting subtle misconfigurations** in JWT claims, DLP surfaces, CI/CD pipelines, or DNS/Access policies. | Mandatory hypothesis before execution, clicking the "smoking-gun" trace line to unlock edits, security vs. business-SLA trade-offs. |
| **D. Audit & Drift Investigation**<br>*("Evidence Workbench")* | **2-Seat Drift ↔ Auditor Lens** (`Cloud Engineer` introduces config drift ↔ `Auditor` maps live posture to regulatory clauses). | Governance, Risk & Compliance (GRC) workflows linking technical telemetry to **BNM RMiT / ISO 27001 / NIST CSF 2.0** evidence. | Live drift injection, clause-to-evidence verification, identifying audit gaps vs. passing controls. |

---

## 3. Per-Lab Experience Type & Persona Mapping

| Lab Title & Route | Status | Suitable Experience Archetype | Workplace Lenses / Seats & Key Mechanics |
| :--- | :---: | :--- | :--- |
| **Workforce Identity Lifecycle**<br>`/workforce-journey` | **Live** *(Redesign Target)* | **A. Multi-Seat Role-Play** *(3 Seats)* | 1. **Requester (Finance Ops)** → *FinCore Treasury ERP* (`403` wall) + *Access Hub* (SoD & ZSP traps)<br>2. **Approver (Finance Manager)** → *AccessGuard Inbox* (15m JIT vs. permanent-admin trap)<br>3. **SecOps (IAM Admin)** → *Identity Threat Console* (live countdown + CAEP Universal Logout) |
| **Controlled AI Financial Actions**<br>`/agentic-transaction` | **Live** | **A. Multi-Seat Role-Play** *(3 Seats)* + **C. Diagnose & Patch (POE)** | 1. **Account Rep (Sales Ops)** → *CRM / Order Portal* + AI Copilot (`#ORD-8842`)<br>2. **Finance Manager** → *ServiceNow Approval Queue* (AI advises; human approves)<br>3. **AI Security Engineer** → *MCP Policy Console* (Telemetry Hunt + broken OBO/DLP patching) |
| **Data Classification, Masking & BYOK Crypto-Shredding**<br>`/data-byok` | **Live** | **A. Multi-Seat Role-Play** *(3 Seats)* | 1. **Banking Customer** → *Mobile KYC & Privacy Portal* (`Delete My Data`)<br>2. **AI / Data Analyst** → *BI / LLM Workbench* (sees plaintext vs. `tok_*` vs. unreadable shredded backup)<br>3. **DPO / KMS Admin** → *Cloud KMS Console* (`Shared Key` blast-radius trap vs. `Tenant BYOK Revoke`) |
| **Chaos & Cyber Resilience Tabletop Simulator**<br>`/resilience-tabletop` | **Live** | **B. Incident War Room** *(2-Seat Hybrid)* | 1. **Incident Commander (SRE)** → *PagerDuty / Cloud Failover War Room* (Blast-Radius Map + R2 WORM)<br>2. **Break-Glass Co-Signer (CISO)** → *Out-of-Band FIDO2 Approval* (2-of-2 dual-custody unlock) |
| **AI Supply Chain & Runtime Kill Switch**<br>`/secops-resilience` | Planned | **B. Incident War Room** + **C. Diagnose & Patch** | Path-to-Production AI-BOM/Cosign gate + Canary Tripwire (`CUST-CANARY-999`) + 3-Tier Kill Switchboard |
| **DevSecOps & Supply-Chain Gatekeeper**<br>`/devsecops-gatekeeper` | Planned | **C. Diagnose & Patch** *(2 Seats)* | 1. **Developer** → *GitHub PR* (leaked secret / poisoned dep)<br>2. **Platform Security** → *OPA/Rego & Cosign Admission Gate* |
| **Zero-Trust SASE & Browser-to-Origin Tunnel**<br>`/sase-tunnel` | Planned | **C. Diagnose & Patch** *(2 Seats)* | 1. **Remote Employee** → *Unmanaged vs. Managed Laptop Browser*<br>2. **Network Admin** → *Cloudflare Access & Gateway DNS Policy Patcher* |
| **Live SecOps Detection & Automated SOAR**<br>`/secops-soar` | Planned | **B. Incident War Room** *(2 Seats)* | 1. **Compromised User / Trigger** → *Anomalous Activity*<br>2. **SOC Analyst** → *SIEM Alert Queue + Sigma/SOAR Containment Playbook* |
| **Continuous Compliance & BNM RMiT / ISO 27001 Mapper**<br>`/grc-compliance` | Planned | **D. Audit & Drift Investigation** *(2 Seats)* | 1. **Cloud Engineer** → *Infra Drift Injector*<br>2. **Auditor / Risk Officer** → *BNM RMiT / ISO 27001 / NIST CSF 2.0 Evidence Portal* |

### 3.1 Supporting Services, Platform Capabilities & Current Gaps (Per Lab)

| Lab Route | Existing Services & Platform Capabilities (Built) | Current Gaps to Build (Services / Platform / UX) |
| :--- | :--- | :--- |
| **`/workforce-journey`**<br>*Workforce Identity Lifecycle* | • **Cloudflare Pages Functions:** `functions/api/workforce-journey/{config, login-provision, request-jit, protected-call, logout}.ts`<br>• **Crypto & IdP Adapters:** `workforceJourneyCrypto.ts`, `idpAdapter.ts`, `_middleware.ts` (W3C `traceparent` + JWT redactor)<br>• **Edge State:** Workers KV (`STATE_KV` for `lab1:dir`, `lab1:revoked`)<br>• **Pillar Repos:** `c2pig/iam-demo` (SCIM 2.0, JML, SoD, 15m JIT PAM), `managed-infrastructure` | • **JIT Approval Queue API:** Add `POST /api/workforce-journey/jit-request` and `jit-approve` (or pending state in `STATE_KV`) so Requester (Seat 1) submits a real pending ticket that Approver (Seat 2) approves/denies.<br>• **3-Seat UI Refactor:** Migrate `WorkforceLabPage.tsx` from single-column wizard to 3-seat Role-Play (ERP + Access Hub ↔ Manager Inbox ↔ SecOps Console).<br>• **Optional Live Mode:** Wire `entra/login` & `entra/callback` OAuth routes + Cloudflare WARP/SWG Shadow AI hooks. |
| **`/agentic-transaction`**<br>*Controlled AI Financial Actions* | • **Client Engine & Contracts:** `src/engine/simulationEngine.ts`, `src/contracts/ecosystemContracts.ts`<br>• **Pillar Repos:** `cross-cloud-agent-identity` (Okta ID-JAG + GCP↔AWS OBO), `agent-governance` (MCP JSON policies), `now-erp-overlay-app` (ServiceNow Fluent + Bedrock SigV4) | • **Live Edge Proxy API:** Currently 100% client-side simulated; needs Cloudflare Pages Functions (`/api/agentic-transaction/*`) + Turnstile/KV rate-limiter for Live Cloud mode.<br>• **3-Seat + POE UI Refactor:** Upgrade `AgenticTransactionPage.tsx` to 3-seat Role-Play + POE/Telemetry Hunt, and fix Step 1 copy/payload drift (`60s` vs `900s` TTL, `stripped_at_frontdoor` flag). |
| **`/data-byok`**<br>*Data Classification & BYOK Crypto-Shredding* | • **Real Browser WebCrypto Engine:** `src/engine/dataByokEngine.ts` (AES-GCM-256, AES-KW key wrap/unwrap, SHA-256 tokenization)<br>• **Contract:** `src/contracts/dataByokContract.ts` | • **Server-Side Edge DLP & Ciphertext Store:** Currently browser-only; add Cloudflare Worker DLP endpoint (`/api/data-byok/tokenize`) + D1/KV encrypted record store so the Analyst seat queries persisted ciphertext after DPO KEK revocation.<br>• **3-Seat UI Refactor:** Refactor `DataByokPage.tsx` into Customer KYC Portal ↔ Data/AI Analyst Workbench ↔ DPO KMS Console (with `Shared Platform Key` blast-radius trap). |
| **`/resilience-tabletop`**<br>*Chaos & Cyber Resilience Tabletop* | • **Deterministic Tabletop Engine:** `src/engine/resilienceTabletopEngine.ts` (R2 WORM, Warm-Standby quorum, 2-of-2 Break-Glass, RTO/RPO scorecard)<br>• **Contract:** `src/contracts/resilienceContract.ts` | • **Live R2 Object Lock Integration (Optional):** Provision real Cloudflare R2 bucket with `COMPLIANCE` Object Lock + Worker `/api/resilience/probe-delete` returning live `403` WORM rejections.<br>• **2-Seat War Room & Defaults Fix:** Remove auto-passing `100/100` defaults in Stage 2, add 2nd CISO FIDO2 co-signer seat, and fix Stage 3 timeline ordering (`+6m`/`+4m`). |
| **`/secops-resilience`**<br>*AI Supply Chain & Kill Switch* | • **Pillar Repo:** `agent-governance` (canary rules & policy definitions)<br>• **Shared Middleware:** `_middleware.ts` W3C tracing | • **Full Lab Build:** Page UI (`SecOpsResiliencePage.tsx`), AI-BOM/Cosign verification engine, Canary Tripwire simulator (`CUST-CANARY-999`), and 3-Tier Kill Switch Edge API (`STATE_KV` circuit breaker). |
| **`/devsecops-gatekeeper`**<br>*DevSecOps & Supply-Chain Gatekeeper* | • **CI/CD Foundation:** GitHub Actions OIDC patterns across repos | • **Full Lab Build:** Page UI, Syft SBOM + Gitleaks/Semgrep/Cosign simulator, OPA/Rego policy evaluator (browser WASM or Worker), and D1 attestation store. |
| **`/sase-tunnel`**<br>*Zero-Trust SASE & Origin Tunnel* | • **Infra Foundation:** `managed-infrastructure` Cloudflare DNS/Pages stack | • **Full Lab Build:** Page UI (Unmanaged vs. Managed browser lens), Cloudflare Access + Tunnel + Gateway DNS Terraform module, and Worker DNS policy-trace API. |
| **`/secops-soar`**<br>*Live SecOps Detection & SOAR* | • **Shared Primitives:** `_middleware.ts` tracing, `/api/workforce-journey/logout` (CAEP revocation) | • **Full Lab Build:** Page UI (2-seat SOC), Sigma detection rule matcher, Cloudflare Workers Logs/D1 incident store, and SOAR containment webhook router (WAF IP block + CAEP). |
| **`/grc-compliance`**<br>*Continuous Compliance & BNM RMiT / ISO 27001* | • **Existing Signals:** `diagram-check.yml`, `ecosystemContracts.ts` | • **Full Lab Build:** Page UI (Engineer Drift ↔ Auditor Evidence lens), posture ingestion Worker + D1 evidence store, and BNM RMiT / ISO 27001 / NIST CSF 2.0 control-mapping dataset. |

### 3.2 Shared Cross-Lab Platform Gaps (Build Once, Reuse Everywhere)

1. **Unified `XRayTelemetryDrawer` Component (`src/components/`):** Consolidate `ObservabilityBar.tsx` (currently only on `/workforce-journey`) and per-page right-hand audit sidebars into one shared sticky-bottom drawer (`Security Audit Feed` + `Live Decoded Proof` with clickable audit rows).
2. **Shared `RoleSwitcherBar` Component (`src/components/`):** Reusable 2–3 seat switcher with live notification badges (`● 1 Pending`, `● 1 Alert`, `Revoked`) for Archetypes A, B, and D.
3. **Live Cloud Circuit Breaker (`functions/api/_middleware.ts` + `STATE_KV`):** Add Cloudflare Turnstile verification + `100 calls/day` global cap before exposing live AWS/Entra/Bedrock endpoints to public traffic.
4. **Unified D1 / KV Persistence Layer (`infra/terraform/`):** Provision a shared free-tier Cloudflare D1 database alongside `STATE_KV` to back persistent encrypted records (`/data-byok`), attestations (`/devsecops-gatekeeper`), SOC incidents (`/secops-soar`), and GRC evidence (`/grc-compliance`).

---

## 4. End-to-End Platform Architecture & Value-Stream Seams

Enterprise security failures happen at the seams between systems. Underlying the adaptive lab UX, all interactive flows correlate across cloud and identity boundaries using a single `correlation_id` and W3C `traceparent`:

```mermaid
flowchart TB
    Hub["0trust.dev Portfolio Hub (/) — Title-Only Cards"]

    subgraph A ["Archetype A: Multi-Seat Role-Play"]
        WF["Workforce Identity Lifecycle<br/>(/workforce-journey · 3 Seats)"]
        AI["Controlled AI Financial Actions<br/>(/agentic-transaction · 3 Seats + POE)"]
        BYOK["Data Classification & BYOK Shredding<br/>(/data-byok · 3 Seats)"]
    end

    subgraph B ["Archetype B: Incident War Room"]
        CHAOS["Chaos & Cyber Resilience Tabletop<br/>(/resilience-tabletop · 2-Seat War Room)"]
        KILL["AI Supply Chain & Kill Switch<br/>(/secops-resilience)"]
        SOAR["Live SecOps & SOAR<br/>(/secops-soar)"]
    end

    subgraph CD ["Archetypes C & D: Diagnose/Patch & Audit"]
        DEV["DevSecOps Gatekeeper (/devsecops-gatekeeper)"]
        SASE["Zero-Trust SASE Tunnel (/sase-tunnel)"]
        GRC["Continuous Compliance GRC (/grc-compliance)"]
    end

    Hub --> A & B & CD
```

---

## 5. Operating Model: App + Infra Correlation & Weekly Stateful Reset

### 2.1 How App Deployment and Infrastructure Deployment Work Together
Infrastructure and Web Experiences are decoupled through **Contract-Driven Handshakes**:

1. **Layer 0 (`managed-infrastructure`)**: Owns foundational cloud zones (`0trust.dev`, `c2pig.dev`), baseline security settings, and cross-cloud OIDC trust modules (`modules/aws-gcp-oidc-trust`). Outputs platform contracts (`zone_id`, `role_arn`, `oidc_issuer`).
2. **Layer 1 (App-Level Terraform)**: Consumes platform outputs to configure application DNS records, Cloudflare Access policies, and serverless state stores (Cloudflare D1 / KV / Vercel Blob), emitting runtime configuration via `./export-env.sh`.
3. **Layer 2 (`0trust.dev` Web Experience Runtime)**: Consumes synced JSON contracts (`mcp-policies.json`, `seed-state.json`, `stack-inventory.json`) to render the 3 Value Stream playgrounds and invoke edge APIs.

### 2.2 Dual-Execution Mode (`⚡ Guided Sandbox` vs. `☁️ Live Cloud`)
- **⚡ Guided Sandbox Mode (Default for Public Visitors)**: Runs immediately in the browser/edge with session-isolated state, real WebCrypto JWT/hash generation (`crypto.subtle`), and deterministic recorded LLM advisories. Zero login friction and **$0.00 marginal cost**.
- **☁️ Live Cloud Mode**: Protected by Cloudflare Turnstile / Access and hard daily rate limits; invokes live deployed serverless endpoints (Vercel, AWS Lambda, Entra SCIM).

### 2.3 How Stateful Experiences Reset Weekly
Because visitors mutate records across the 3 value streams (deprovisioning users, releasing ERP holds, or pulling the agent kill switch), state hygiene is enforced at three levels:

```mermaid
sequenceDiagram
    autonumber
    participant Cron as GitHub Actions / CF Cron (Sunday 00:00 UTC)
    participant API as Experience Admin Endpoint (/api/admin/reset)
    participant DB as Stateful Store (Cloudflare D1 / KV / Vercel Blob)
    participant IdP as Entra ID / Auth0 / Okta Test Directory

    Cron->>API: POST /api/admin/reset (Bearer RESET_WEBHOOK_SECRET)
    API->>DB: Truncate mutated tables (users, credit_exceptions, audit_events, agent_states)
    API->>DB: Load canonical seed snapshot (seed-state.json)
    API->>IdP: Reconcile synthetic personas (Reset Sarah to baseline Joiner state)
    API-->>Cron: 200 OK (Canonical baseline restored across all 3 Value Streams)
```

1. **Per-Visitor Session Isolation (`1h TTL`)**: Visitor mutations in Sandbox mode are scoped to an ephemeral session key so concurrent visitors never overwrite each other's walkthroughs.
2. **Scheduled Weekly Reset (`cron: '0 0 * * 0'`)**: Every Sunday at `00:00 UTC`, a scheduled GitHub Actions workflow (or Cloudflare Cron Trigger) restores `seed-state.json` across the live database and resets test directory personas.
3. **On-Demand UI Reset Button**: A **`↺ Reset Value Stream`** action in the top bar resets the active journey immediately during live demos.

---

## 6. Adaptive Lab Shell & Detailed Scenario Reference

Each lab adapts its main canvas to its archetype (Role-Play Workplace Apps, Incident War Room, Broken-Policy Patcher, or Audit Workbench), framed by the lightweight shared shell and sticky bottom **X-Ray Telemetry Drawer**:

```text
┌──────────────────────────────────────────────────────────────────────────────────────────┐
│ [← All Labs]  <Title-Only Lab Name>            [Milestones / Mode]             [↺ Reset] │
├──────────────────────────────────────────────────────────────────────────────────────────┤
│ ADAPTIVE NAVIGATION (Role Switcher w/ Live Badges  OR  War-Room Status  OR  POE Stepper)  │
├──────────────────────────────────────────────────────────────────────────────────────────┤
│                                                                                          │
│  ADAPTIVE WORKPLACE CANVAS (Normal Document Scroll — tailored per Archetype A/B/C/D)     │
│  • Archetype A: Realistic SaaS app per seat (ERP / Access Hub / Approval Inbox / SecOps) │
│  • Archetype B: Blast-Radius Map + Containment Controls + Out-of-Band Co-Signer          │
│  • Archetype C: Predict-Observe-Explain + Telemetry Hunt + Broken-Policy Patcher         │
│  • Archetype D: Drift Injector + Regulatory Clause Evidence Workbench                    │
│                                                                                          │
├──────────────────────────────────────────────────────────────────────────────────────────┤
│ STICKY BOTTOM X-RAY TELEMETRY DRAWER (Collapsed 1-line ticker; expands in-flow)          │
│ [Security Audit Feed]  [Live Decoded Proof: JWT / WebCrypto / W3C traceparent / CAEP]    │
└──────────────────────────────────────────────────────────────────────────────────────────┘
```

---

### 3.1 Value Stream 1: Workforce-to-Edge Zero Trust (`/workforce-journey`)
* **Unified Storyline**: Follow **Sarah** from her first day onboarding to working across SaaS/GenAI apps, through an active credential hijack and automated remediation.

#### Stage 1: Onboarding, Mover SoD & JIT PAM (`iam-demo`)
- **Interactive Actions**:
  - **Joiner**: Fire `POST /scim/v2/Users` $\to$ provisions Sarah with birthright `Support-Reader` access.
  - **Mover**: Transfer Sarah to *Payments Engineering* $\to$ Segregation of Duties (SoD) strips old roles and assigns zero standing admin privileges.
  - **JIT Elevation**: Attempt a privileged call (`403 Standing Privilege Denied`) $\to$ request a **15-minute JIT grant** via `pam-api` $\to$ live countdown timer unlocks `/api/privileged/*`.

#### Stage 2: SASE Edge, CASB & Shadow AI Protection (`Cloudflare One`)
- **Interactive Actions**:
  - **Managed Device Posture**: Verify Cloudflare WARP + EDR posture before permitting internal ZTNA access.
  - **Shadow AI Block**: Sarah attempts to upload `q4-M&A-forecast.xlsx` to an unsanctioned public AI site $\to$ intercepted by Cloudflare SWG with a Zero Trust block page.
  - **Inline GenAI Prompt DLP**: Sarah pastes an AWS secret key (`AKIA...`) or customer SSN into a sanctioned AI chat $\to$ Cloudflare HTTP inspection blocks the prompt inline before it leaves the corporate edge.
  - **API-Driven CASB Scan**: Out-of-band posture scan flags an exposed Google Drive secret and unguarded GitHub branch with 1-click Terraform remediations.

#### Stage 3: Post-Login Identity Threat Protection (`Okta for Security`)
- **Interactive Actions**:
  - **Mid-Session Threat Signal**: Inject an OpenID **Shared Signals Framework (SSF / CAEP)** `device-compliance-change` event (WARP/EDR disabled) or simulate a session cookie replay from an impossible geo/ASN.
  - **Entity Risk & Universal Logout**: Watch Sarah's Okta Entity Risk gauge surge from `LOW` $\to$ `CRITICAL`, triggering **Universal Logout**—revoking her active sessions across Okta, Salesforce, AWS, and internal tools plus suspending her SCIM status within 2 seconds.

---

### 3.2 Value Stream 2: Autonomous Agent Transaction (`/agentic-transaction`)
* **Unified Storyline**: Sarah asks an Enterprise AI Agent to audit and release a blocked `$145,000` customer order (`ORD-1042`). A single `correlation_id` and W3C `traceparent` links every hop across Okta, GCP, AWS, MCP, and ServiceNow.

```mermaid
sequenceDiagram
    autonumber
    actor User as Sarah (Operator)
    participant Agent as AI Agent (GCP Vertex)
    participant Okta as Okta (ID-JAG) & AWS STS (OBO)
    participant MCP as MCP Policy Proxy (agent-governance)
    participant SNOW as ServiceNow Overlay (now-erp-overlay-app)
    participant Bedrock as AWS Bedrock (SigV4)

    User->>Agent: "Audit & release blocked order ORD-1042 ($145,000)"
    Note over Agent,Okta: STAGE 1: Cross-App & Cross-Cloud Delegation
    Agent->>Okta: Strip raw user token; exchange via ID-JAG & GCP->AWS OBO
    Okta-->>Agent: Scoped oauth-id-jag+jwt & short-lived AWS STS Role
    Note over Agent,MCP: STAGE 2: MCP Runtime Policy Interception
    Agent->>MCP: JSON-RPC tools/call (audit_and_release_order, $145,000)
    MCP->>MCP: Verify RBAC allowlist + Regex DLP scan + Threshold check (>$200)
    Note over MCP,Bedrock: STAGE 3: System of Action & HITL Gate
    MCP->>SNOW: Trigger AuditCreditExceptionFlow (status -> PROCESSING)
    SNOW->>Bedrock: Signed SigV4 InvokeModel (Customer metrics + exposure)
    Bedrock-->>SNOW: 200 OK (AI Risk Advisory + x-amzn-requestid)
    Note over SNOW: Invariant: Flow stays PROCESSING (Never auto-releases)
    User->>SNOW: Approve in HITL Queue -> POST /agent-callback (X-Agent-Callback-Token)
    SNOW-->>User: Status -> RELEASED + Joined Audit Event (correlation_id + aws_request_id)
```

#### Stage 1: Cross-App & Cross-Cloud Delegated Identity (`Okta ID-JAG` + `cross-cloud-agent-identity`)
- **Happy Path**: Exchanges user context for an IETF **Okta ID-JAG (`typ: oauth-id-jag+jwt`)** via RFC 8693 $\to$ RFC 7523, then federates from **GCP Vertex AI** to **AWS AgentCore / STS (`AssumeRoleWithWebIdentity`)** while stripping the user's raw session JWT at the frontdoor.
- **Red-Team Attacks**:
  - 🔴 *Forward Raw User JWT* $\to$ `401 RawTokenRejected` (Confused Deputy Invariant 1).
  - 🔴 *Cross-App ID-JAG Replay (Wrong `aud`)* $\to$ `400 invalid_grant (Audience Mismatch)`.
  - 🔴 *Spoof GCP Service Account (`sub`)* $\to$ Rejected by `modules/aws-gcp-oidc-trust` IAM role condition.

#### Stage 2: MCP Runtime Policy Interceptor (`agent-governance`)
- **Happy Path & Policy Controls**: Evaluates the agent's JSON-RPC 2.0 `tools/call` against declarative policies:
  - 🟢 *Compliant Tool Call* (`customer_metrics_lookup`) $\to$ passes with W3C `traceparent`.
  - 🔴 *RBAC Violation* (`support-agent` persona calls `execute_erp_refund`) $\to$ `-32001 ToolExecutionDenied` (`policies/tool-allowlist.json`).
  - 🔴 *DLP Violation* (arguments contain bearer token / SSN / credit card) $\to$ `-32002 DLPViolationDetected` (`policies/dlp-classification.json`).
  - 🟡 *HITL Threshold Trigger* (`$145,000` exceeds `$200` limit in `policies/hitl-thresholds.json`) $\to$ enforces human approval gate.

#### Stage 3: Enterprise System of Action & HITL Release (`now-erp-overlay-app`)
- **Interactive ServiceNow Workspace**:
  - Transitions `ORD-1042` from `BLOCKED` $\to$ `PROCESSING` across the 5 Order-to-Cash tabs (`Credit`, `Order`, `Fulfillment`, `Invoice`, `Cash`).
  - Executes the **AWS SigV4 signed `InvokeModel`** call to Amazon Bedrock and logs `BEDROCK_RESULT` with `x-amzn-requestid`.
  - **Non-Delegation Proof**: Demonstrates that the automated flow cannot set `RELEASED`. The visitor completes the transaction in the **HITL Callback Panel** (`POST /api/x_ent_erp_ovl/v1/agent-callback`), writing the final `CALLBACK` audit event linked to Stage 1 and Stage 2.

---

### 3.3 Value Stream 3: AI Supply Chain & SecOps Containment (`/secops-resilience`)
* **Unified Storyline**: Prove how an enterprise prevents tampered AI agents from reaching production (**Path-to-Production**), and how it contains a legitimately deployed agent within milliseconds if it is compromised at runtime (**Agentic Kill Switch**).

#### Stage 1: Supply Chain Risk & Path-to-Production Gate (`SLSA L3 + Cosign + AI-BOM`)
- **Interactive 5-Gate Pipeline**:
  1. **Source Gate**: Signed git commit + branch protection verification.
  2. **Dependency & CycloneDX AI-BOM Gate**: Validates lockfile integrity, blocks typosquatted MCP server packages, and verifies the **AI-BOM** (cryptographically pinning the Bedrock model ID, system prompt SHA-256 hash, and MCP tool schema digest).
  3. **Hermetic OIDC Build**: Ephemeral GitHub Actions build using OIDC federation (zero static cloud keys).
  4. **SLSA Level 3 & Sigstore Cosign**: Keyless OIDC signing recorded in the Rekor transparency log.
  5. **Runtime Admission Controller**: Blocks deployment if anyone tampers with the container image, system prompt, or MCP tool definitions post-build (`AdmissionDenied: AI-BOM Digest Mismatch`).

#### Stage 2: Runtime Anomaly & Canary Tripwires (`Indirect Prompt Injection`)
- **Interactive Compromise Scenarios**:
  - 🔴 *Scenario A (Canary Trap)*: The deployed agent processes an untrusted external ticket containing a hidden indirect prompt injection instructing it to dump all customer records. Touching canary row `CUST-CANARY-999` trips the alarm at `t+0ms`.
  - 🔴 *Scenario B (Runaway Velocity Loop)*: The agent enters a recursive tool retry loop (>5 calls/sec), tripping the Denial-of-Wallet velocity detector.

#### Stage 3: 3-Tier Agentic Kill Switch & Cascade Revocation
- **Tactile Containment Switchboard & Millisecond Timeline**:
  - 🟡 **Tier 1 — Surgical Tool Freeze (`t+12ms`)**: Strips all mutating MCP tools at the policy proxy, downgrading the agent to read-only diagnostics.
  - 🟠 **Tier 2 — Agent Identity Quarantine (`t+45ms`)**: Simultaneously revokes active Okta ID-JAG / Auth0 sessions, flushes GCP OIDC tokens, and attaches an inline `Deny *` policy to the AWS STS session role.
  - 🔴 **Tier 3 — Global Fleet Circuit Breaker (`t+110ms`)**: Drops all agent gateway traffic at the Cloudflare edge and freezes pending ServiceNow callback endpoints.

---

## 4. Free-Tier Technology Stack & Monthly Cost ($0.00 – $0.50/mo)

| Layer | Technology | Free-Tier Allowance | Estimated Cost |
| :--- | :--- | :--- | :---: |
| **DNS, CDN & WAF** | Cloudflare Free Plan (`0trust.dev`) | Unlimited DNS, Universal SSL, 5 WAF rules | **$0.00** |
| **Web Hosting & Edge API** | Cloudflare Pages + Pages Functions *(or Vercel Hobby)* | Unlimited static bandwidth; 100k function calls/day | **$0.00** |
| **Stateful Database** | Cloudflare D1 (SQLite) + KV *(or Vercel Blob)* | 5 GB storage, 5M row reads/day, 100k writes/day | **$0.00** |
| **Cryptographic Engine** | Browser & Edge Web Crypto API (`crypto.subtle`) | Native ES256/RS256 JWT signing & SHA-256 digests | **$0.00** |
| **Abuse & Bot Protection** | Cloudflare Turnstile + Cloudflare Access | Unlimited Turnstile widgets; 50 Zero Trust seats | **$0.00** |
| **Workforce & Agent IdPs** | Microsoft Entra ID (Free) + Auth0 (Free) | 50,000 MAUs (Entra) / 7,500 MAUs (Auth0) | **$0.00** |
| **Cross-Cloud Runtime** | AWS STS ($0 forever) + Lambda (1M free) + GCP Cloud Run (2M free) | Used only when toggled to *Live Cloud Mode* | **$0.00** |
| **LLM Inference** | Recorded Advisories (Sandbox) + Bedrock Claude 3 Haiku (Live) | Recorded = $0; Live capped at 100 calls/day via KV | **$0.00 – $0.50** |
| **CI/CD & Weekly Cron** | GitHub Actions (`deploy-app.yml` & `weekly-reset.yml`) | Unlimited minutes on public repos | **$0.00** |

---

## 5. Risk Matrix & Defensive Controls

| Risk Vector | Mitigation Built Into the Architecture |
| :--- | :--- |
| **1. Denial of Wallet (Cost Spike)** | • Default to deterministic Sandbox mode ($0 cost).<br>• Edge KV circuit breaker caps live cloud/LLM calls to `100/day` globally.<br>• Terraform `reserved_concurrent_executions = 2` on Lambda + $5 AWS Budget alert. |
| **2. Credential Leakage** | • Zero secrets in client bundles; all callback/SCIM tokens stay in server-side Edge secrets.<br>• GitHub Actions authenticates to AWS/GCP via OIDC Workload Identity Federation.<br>• CI runs regex DLP checks from `agent-governance/policies/dlp-classification.json`. |
| **3. State Vandalism / Stored XSS** | • Strict enum/template inputs on all playground forms (no arbitrary user-submitted HTML/text stored in shared tables).<br>• Per-session sandbox isolation + Sunday `00:00 UTC` canonical database reset. |
| **4. IdP Directory Pollution** | • Fixed pool of synthetic personas (`Sarah`, `Alex`, `Jordan`) rather than unbounded user creation in Entra/Auth0. |

---

## 6. Maintainability & Lifecycle Orchestration (`Create` / `Update` / `Reset` / `Delete`)

```text
0trust.dev/
├── docs/
│   └── EXPERIENCE_BLUEPRINT.md         # This architecture & UX record
├── src/
│   ├── pages/
│   │   ├── Home.tsx                    # Master Portfolio Hub & 3 Value-Stream Selector
│   │   ├── WorkforceJourney.tsx        # /workforce-journey (JML -> SASE/CASB -> Okta ITP)
│   │   ├── AgenticTransaction.tsx      # /agentic-transaction (ID-JAG/OBO -> MCP -> ServiceNow)
│   │   └── SecOpsResilience.tsx        # /secops-resilience (Supply Chain/AI-BOM -> Kill Switch)
│   └── contracts/                      # Synced policy/schema JSONs + seed-state.json
├── functions/api/                      # Edge endpoints (state read/write + /api/admin/reset)
├── infra/terraform/                    # Cloudflare Pages, DNS & D1/KV bindings
└── .github/workflows/
    ├── deploy-app.yml                  # CI/CD: Typecheck, build & deploy on push to main
    └── weekly-reset.yml                # Cron (0 0 * * 0): Weekly reset to seed-state.json
```

- **CREATE**: `managed-infrastructure` provisions zones and OIDC trust $\to$ app Terraform binds DNS/D1 $\to$ `./export-env.sh` generates runtime contract.
- **UPDATE**: Merging to `main` (or receiving a `repository_dispatch` from a spoke repo) validates contracts and deploys to Cloudflare Pages / Vercel.
- **RESET**: Weekly Sunday cron (`0 0 * * 0`) and on-demand webhook wipe mutated tables back to `seed-state.json`.
- **DELETE / HIBERNATE**: Any live cloud showcase stack can be torn down via `terraform destroy` at any time while `0trust.dev` continues serving all 3 Value Stream Guided Sandbox experiences (covering all 9 security domains) at **$0.00 cost**.
