# 0trust.dev Interactive Experience & Operating Model Blueprint

> **Purpose:** Architectural record and UX design specification for the `0trust.dev` interactive security playground portal. Rather than fragmenting the portfolio into 9 isolated point-product pages, `0trust.dev` organizes all **9 Enterprise AI & Cloud Security Capabilities** into **3 End-to-End Value Stream Playgrounds** (User Journeys), backed by a unified **Free-Tier Operating Model ($0/mo)**, **Weekly Stateful Reset**, and **Contract-Driven IaC Correlation**.

---

## 1. Value-Stream Architecture: Combining 9 Capabilities into 3 End-to-End Journeys

Enterprise security failures happen at the seams between systems. By structuring `0trust.dev` around **3 Flagship Value Streams**, visitors can either execute a complete end-to-end transaction from Stage 1 $\to$ Stage 3 with a single `correlation_id`, or jump directly into any stage to inject targeted Red-Team attacks.

```mermaid
flowchart TB
    Hub["0trust.dev Master Portfolio Hub (/)"]

    subgraph VS1 ["Value Stream 1: Workforce-to-Edge Zero Trust (/workforce-journey)"]
        direction LR
        S1_1["Stage 1: Lifecycle & JIT PAM<br/>(SCIM 2.0, JML, SoD, 15m JIT)<br/>[iam-demo]"] --> S1_2["Stage 2: SASE Edge & Shadow AI<br/>(Cloudflare SWG, CASB, Prompt DLP)<br/>[managed-infrastructure]"] --> S1_3["Stage 3: Continuous Threat Response<br/>(Okta ITP, SSF/CAEP, Universal Logout)<br/>[Okta Security]"]
    end

    subgraph VS2 ["Value Stream 2: Autonomous Agent Transaction (/agentic-transaction)"]
        direction LR
        S2_1["Stage 1: Delegated Agent Identity<br/>(Okta ID-JAG + GCP ↔ AWS OBO)<br/>[cross-cloud-agent-identity]"] --> S2_2["Stage 2: MCP Policy Interceptor<br/>(RBAC Allowlist, Regex DLP, Thresholds)<br/>[agent-governance]"] --> S2_3["Stage 3: System of Action & HITL<br/>(ServiceNow Fluent + Bedrock SigV4)<br/>[now-erp-overlay-app]"]
    end

    subgraph VS3 ["Value Stream 3: AI Supply Chain & SecOps Containment (/secops-resilience)"]
        direction LR
        S3_1["Stage 1: Path-to-Production Gate<br/>(SLSA L3, Cosign, CycloneDX AI-BOM)<br/>[Supply Chain Protection]"] --> S3_2["Stage 2: Runtime Anomaly Tripwires<br/>(Indirect Prompt Injection & Canary Trap)<br/>[agent-governance]"] --> S3_3["Stage 3: 3-Tier Agentic Kill Switch<br/>(Tool Freeze, Token Revoke, Fleet Cutoff)<br/>[Emergency Containment]"]
    end

    Hub --> VS1 & VS2 & VS3
```

### Value Stream Mapping Matrix (3 Journeys $\times$ 3 Stages = 9 Capabilities)

| Value Stream Route | Stage 1 | Stage 2 | Stage 3 | End-to-End Value Proposition |
| :--- | :--- | :--- | :--- | :--- |
| **1. `/workforce-journey`**<br/>*Workforce-to-Edge Zero Trust* | **Workforce IAM & JIT PAM**<br/>(SCIM 2.0, JML, 15m JIT)<br/>[`iam-demo`](https://github.com/c2pig/iam-demo) | **Cloudflare CASB & SASE**<br/>(WARP ZTNA, Shadow AI Block, Inline Prompt DLP) | **Okta for Security (ITP)**<br/>(Shared Signals SSF/CAEP, Entity Risk, Universal Logout) | Secures the human operator from onboarding and device/edge inspection to mid-session threat containment. |
| **2. `/agentic-transaction`**<br/>*Autonomous Agent Transaction* | **Okta ID-JAG & Cross-Cloud OBO**<br/>(`oauth-id-jag+jwt`, GCP $\leftrightarrow$ AWS STS)<br/>[`cross-cloud-agent-identity`](https://github.com/c2pig/cross-cloud-agent-identity) | **MCP Runtime Governance**<br/>(JSON-RPC `tools/call` RBAC, DLP, HITL Thresholds)<br/>[`agent-governance`](https://github.com/c2pig/agent-governance) | **ServiceNow Agentic ERP Overlay**<br/>(5-Stage O2C, SigV4 Bedrock, Callback Release Gate)<br/>[`now-erp-overlay-app`](https://github.com/c2pig/now-erp-overlay-app) | Traces a single user request across cross-app/cloud delegation, MCP policy enforcement, and audited ERP execution. |
| **3. `/secops-resilience`**<br/>*Supply Chain & Runtime Kill Switch* | **Supply Chain Path-to-Prod**<br/>(SLSA L3, Sigstore Cosign, CycloneDX **AI-BOM**) | **Runtime Anomaly & Canary Tripwires**<br/>(Indirect Prompt Injection, Velocity Loop Detection) | **3-Tier Agentic Kill Switch**<br/>(Surgical Tool Freeze, Identity Quarantine, Fleet Cutoff) | Pairs pre-deployment cryptographic provenance (*"Trust what you deploy"*) with millisecond runtime containment (*"Kill it when compromised"*). |

---

## 2. Operating Model: App + Infra Correlation & Weekly Stateful Reset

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

## 3. Detailed UX Design for the 3 Value Stream Playgrounds

Every value stream shares a cohesive **3-Pane Mission Control Layout** topped by an interactive **3-Stage Pipeline Stepper**:

```
┌──────────────────────────────────────────────────────────────────────────────────────────┐
│ 0trust.dev / [Value Stream]         [⚡ Sandbox | ☁️ Live Cloud]  [↺ Reset]  [GitHub ↗] │
├──────────────────────────────────────────────────────────────────────────────────────────┤
│  [ ▶ Run Full Journey ]    ● Stage 1 ──────────────► ● Stage 2 ──────────────► ● Stage 3 │
├────────────────────────┬────────────────────────────────────────┬────────────────────────┤
│ 1. STAGE & RED-TEAM    │ 2. INTERACTIVE APPLICATION SURFACE     │ 3. FORENSIC TELEMETRY  │
│    CONTROLLER (30%)    │    (Center Pane - 45%)                 │    (Right Pane - 25%)  │
│                        │                                        │                        │
│ • Guided Stage Actions │ • Domain Workspace / Control Plane     │ • Decoded JWT / ID-JAG │
│ • Persona Switcher     │ • Live State Machine & Approvals       │ • W3C traceparent      │
│ • "Inject Attack"      │ • Cross-Stage Correlation Banner       │ • Append-Only Audit    │
│   Boundary Tests       │                                        │ • Terraform HCL Drawer │
└────────────────────────┴────────────────────────────────────────┴────────────────────────┘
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
