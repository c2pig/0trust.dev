# 0trust.dev Interactive Experience & Operating Model Blueprint

> **Purpose:** Architectural record and UX design specification for the `0trust.dev` interactive security playground portal, covering the **Operating Model**, **Weekly Stateful Reset**, **Free-Tier Technology Stack**, **Cost & Risk Controls**, **Lifecycle Orchestration**, and the **9 Interactive Domain Experiences** across the Enterprise AI & Cloud Security landscape.

---

## 1. Unified Sitemap & 9-Experience Catalog

Each experience lives on its own route under `0trust.dev/*` and shares a consistent **3-Pane Mission Control UX** (`Left: Scenario & Red-Team Attack Controller` | `Center: Interactive Domain Surface` | `Right: Live Forensic Telemetry & IaC Contract`).

```mermaid
flowchart TD
    Hub["0trust.dev Master Portfolio Hub (/)"]

    subgraph Identity ["Pillar A: Workforce & Cross-App Identity"]
        E1["/jml<br/>SCIM 2.0, JML & JIT PAM"]
        E2["/okta-id-jag<br/>Okta ID-JAG Cross-App & Agent Auth"]
        E3["/okta-security<br/>Okta ITP, CAEP/SSF & Universal Logout"]
    end

    subgraph AgentSec ["Pillar B: Autonomous Agent Security & Governance"]
        E4["/agent-identity<br/>Cross-Cloud OBO (GCP ↔ AWS)"]
        E5["/agent-governance<br/>MCP Policy Proxy, RBAC & DLP"]
        E6["/agent-kill-switch<br/>Emergency Containment & Cascade Revocation"]
    end

    subgraph EdgeApp ["Pillar C: SASE Edge, SaaS & System of Action"]
        E7["/cloudflare-sase<br/>Cloudflare CASB, SASE & Shadow AI"]
        E8["/servicenow-overlay<br/>Order-to-Cash Bedrock HITL"]
    end

    subgraph Delivery ["Pillar D: Supply Chain & Platform IaC"]
        E9["/supply-chain<br/>SLSA L3, Cosign & AI-BOM Gate"]
        E10["/infrastructure<br/>managed-infrastructure IaC Graph"]
    end

    Hub --> Identity & AgentSec & EdgeApp & Delivery
```

| Route | Experience Name | Primary Security Domain | Backing Repo / Standard |
| :--- | :--- | :--- | :--- |
| **`/jml`** | Workforce IAM & JIT PAM | SCIM 2.0, JML Lifecycle, SoD, Zero Standing Privilege | [`iam-demo`](https://github.com/c2pig/iam-demo) |
| **`/agent-identity`** | Cross-Cloud Agent Identity | OBO Token Exchange, Token Stripping, GCP $\leftrightarrow$ AWS Federation | [`cross-cloud-agent-identity`](https://github.com/c2pig/cross-cloud-agent-identity) |
| **`/agent-governance`** | MCP Runtime Governance | JSON-RPC `tools/call` Interceptor, RBAC, Regex DLP, HITL Queue | [`agent-governance`](https://github.com/c2pig/agent-governance) |
| **`/servicenow-overlay`** | ServiceNow Agentic ERP Overlay | 5-Stage Order-to-Cash, SigV4 Bedrock Audit, Callback Release Gate | [`now-erp-overlay-app`](https://github.com/c2pig/now-erp-overlay-app) |
| **`/okta-id-jag`** | Okta ID-JAG Cross-App Access | IETF `oauth-id-jag+jwt`, RFC 8693 $\to$ RFC 7523 Cross-App Auth | Okta Cross-App / IETF OAuth WG |
| **`/okta-security`** | Okta for Security (ITP) | Shared Signals (SSF/CAEP), Entity Risk Policy, Universal Logout | OpenID SSF / CAEP + Okta ITP |
| **`/cloudflare-sase`** | CASB & SASE (Cloudflare One) | Shadow AI Discovery, Inline GenAI Prompt DLP, WARP ZTNA, API CASB | [`managed-infrastructure`](https://github.com/c2pig/managed-infrastructure) |
| **`/agent-kill-switch`** | Agentic Kill Switch | 3-Tier Circuit Breaker, Canary Tripwires, Multi-Cloud Revocation | [`agent-governance`](https://github.com/c2pig/agent-governance) |
| **`/supply-chain`** | Supply Chain & Path-to-Prod | SLSA Level 3, Sigstore Cosign, CycloneDX SBOM & AI-BOM Admission | GitHub OIDC / SLSA / Sigstore |

---

## 2. Operating Model: App + Infra Correlation & Weekly Stateful Reset

### 2.1 How App Deployment and Infrastructure Deployment Work Together
Infrastructure and Web Experiences are decoupled through **Contract-Driven Handshakes**:

1. **Layer 0 (`managed-infrastructure`)**: Owns foundational cloud zones (`0trust.dev`, `c2pig.dev`), baseline security settings, and cross-cloud OIDC trust modules (`modules/aws-gcp-oidc-trust`). Outputs platform contracts (`zone_id`, `role_arn`, `oidc_issuer`).
2. **Layer 1 (App-Level Terraform)**: Consumes platform outputs to configure application DNS records, Cloudflare Access policies, and serverless state stores (Cloudflare D1 / KV / Vercel Blob), emitting runtime configuration via `./export-env.sh`.
3. **Layer 2 (`0trust.dev` Web Experience Runtime)**: Consumes synced JSON contracts (`mcp-policies.json`, `seed-state.json`, `stack-inventory.json`) to render interactive simulations and call edge APIs.

### 2.2 Dual-Execution Mode (`⚡ Guided Sandbox` vs. `☁️ Live Cloud`)
- **⚡ Guided Sandbox Mode (Default for Public Visitors)**: Runs immediately in the browser/edge with session-isolated state and real WebCrypto JWT/hash generation (`crypto.subtle`) plus deterministic recorded LLM advisories. Zero login friction and **$0.00 marginal cost**.
- **☁️ Live Cloud Mode**: Protected by Cloudflare Turnstile / Access and hard daily rate limits; invokes live deployed serverless endpoints (Vercel, AWS Lambda, Entra SCIM).

### 2.3 How Stateful Experiences Reset Weekly
Because visitors mutate records (deprovisioning users in `/jml`, releasing holds in `/servicenow-overlay`, tripping the kill switch in `/agent-kill-switch`), state hygiene is enforced at three levels:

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
    API-->>Cron: 200 OK (Canonical baseline restored)
```

1. **Per-Visitor Session Isolation (`1h TTL`)**: Visitor mutations in Sandbox mode are scoped to an ephemeral session key so concurrent visitors never overwrite each other's walkthroughs.
2. **Scheduled Weekly Reset (`cron: '0 0 * * 0'`)**: Every Sunday at `00:00 UTC`, a scheduled GitHub Actions workflow (or Cloudflare Cron Trigger) restores `seed-state.json` across the live database and resets test directory personas.
3. **On-Demand UI Reset Button**: A **`↺ Reset Scenario`** action in the top bar resets the active experience immediately during live demos.

---

## 3. Detailed UX Design for All 9 Interactive Experiences

### 3.1 Core Repository Experiences (1–4)

#### ① `/jml` — Workforce IAM, SCIM 2.0 & JIT PAM (`iam-demo`)
- **Left Pane (Controller)**: 4-step storyboard following *Sarah*:
  1. **Joiner**: Fire `POST /scim/v2/Users` $\to$ birthright provisioning.
  2. **Mover**: Transfer department (*Support* $\to$ *Payments*) $\to$ Segregation of Duties (SoD) revokes old access and assigns zero standing admin privileges.
  3. **JIT PAM**: Attempt `/api/privileged/refund` (`403 Denied`) $\to$ request 15-minute JIT elevation via `pam-api` $\to$ live countdown timer unlocks the endpoint.
  4. **Leaver**: Emergency termination (`PATCH /scim/v2/Users active=false`) $\to$ revokes tokens across apps.
- **Center Pane**: Interactive Employee Directory, Entitlement Matrix, and JIT Approval Console.
- **Right Pane**: SCIM 2.0 RFC 7643/7644 JSON payloads, Cloudflare Access JWT claims, and audit log rows.

#### ② `/agent-identity` — Cross-Cloud Agent Identity (`cross-cloud-agent-identity`)
- **Left Pane (Controller)**:
  - **Happy Path**: Trigger 4-hop delegated call (`User Auth0 JWT` $\to$ `Frontdoor Token Stripping` $\to$ `GCP Vertex AI Agent OIDC` $\to$ `AWS STS AssumeRoleWithWebIdentity` $\to$ `AWS Lambda`).
  - **Red-Team Attacks**:
    - 🔴 *Forward Raw User JWT to AWS* $\to$ `401 RawTokenRejected` (Invariant 1).
    - 🔴 *Tamper OIDC Audience (`aud`)* $\to$ `AccessDenied` at AWS STS.
    - 🔴 *Spoof GCP Service Account (`sub`)* $\to$ Blocked by `aws-gcp-oidc-trust` IAM trust policy.
- **Center & Right Panes**: Side-by-side **Cryptographic Token Diff** comparing the stripped inbound user JWT against the outbound Google OIDC token and scoped AWS STS credentials.

#### ③ `/agent-governance` — MCP Policy Interceptor & Guardrails (`agent-governance`)
- **Left Pane (Controller)**: Persona toggle (`support-agent` vs. `erp-operator`) + 4 preset MCP `tools/call` payloads:
  - 🟢 *Compliant Lookup* (`customer_metrics_lookup`) $\to$ `200 OK` with W3C `traceparent`.
  - 🔴 *RBAC Deny* (`support-agent` calls `execute_erp_refund`) $\to$ `-32001 ToolExecutionDenied`.
  - 🔴 *DLP Secret Block* (payload contains API key / SSN / credit card) $\to$ `-32002 DLPViolationDetected`.
  - 🟡 *HITL Threshold Escalation* (`$850` refund exceeds `$200` limit) $\to$ routes to `PENDING_HUMAN_APPROVAL`.
- **Center Pane**: Live MCP Policy Pipeline visualizer + interactive **Human Approval Queue** tab.
- **Right Pane**: JSON-RPC 2.0 request/response inspector and OpenTelemetry audit event stream.

#### ④ `/servicenow-overlay` — ServiceNow Fluent Order-to-Cash HITL (`now-erp-overlay-app`)
- **Left & Center Panes**: 5-stage ServiceNow Workspace (`Credit`, `Order`, `Fulfillment`, `Invoice`, `Cash`).
  - Click **"Run Agentic Audit"** on a `BLOCKED` row (`ORD-1042`) $\to$ transitions to `PROCESSING`, looks up `customer_metrics`, signs an **AWS SigV4 `InvokeModel`** request to Amazon Bedrock, and records the AI advisory.
  - **Invariant Proof**: Highlights that the automated flow **never** transitions the row to `RELEASED`.
  - **Callback Dispatcher**: Submit `POST /api/x_ent_erp_ovl/v1/agent-callback` with `X-Agent-Callback-Token` and decision (`APPROVED` / `DENIED`) to release or re-block the order.
- **Right Pane**: SigV4 canonical request headers, `sys_audit` field deltas, and `x_ent_erp_ovl_audit_events` joined via `correlation_id` and `x-amzn-requestid`.

---

### 3.2 Extended AI & Enterprise Security Experiences (5–9)

#### ⑤ `/okta-id-jag` — Okta ID-JAG Cross-App Access
- **Thesis**: Replace brittle N-to-N SaaS OAuth consent screens and over-privileged agent service accounts with centralized **Identity Assertion Authorization Grants (`draft-ietf-oauth-identity-assertion-authz-grant`)**.
- **Protocol Walkthrough**:
  1. User logs into **Requesting App A (AI Workspace)** via OIDC.
  2. App A calls **Okta Token Exchange (RFC 8693)** requesting `urn:ietf:params:oauth:token-type:id-jag` for **Target App B (ERP / MCP Server)**.
  3. Okta evaluates centralized Cross-App Policy and mints a short-lived signed `oauth-id-jag+jwt`.
  4. App A presents the ID-JAG to App B via **RFC 7523 (`jwt-bearer`)** and receives a scoped access token.
- **Attack Scenarios**:
  - 🔴 *Cross-App Token Replay*: Replay an ID-JAG minted for *Jira* against *ERP* $\to$ rejected by `aud` validation.
  - 🔴 *Unsanctioned Shadow Agent*: Unapproved app requests an ID-JAG $\to$ blocked at Okta policy evaluation.
  - 🟡 *Automatic Scope Down-Scoping*: Agent requests `orders:write`, Okta issues ID-JAG constrained to `orders:read`.

#### ⑥ `/okta-security` — Okta for Security (ITP, SSF/CAEP & Universal Logout)
- **Thesis**: Continuous post-authentication threat protection using the OpenID **Shared Signals Framework (SSF)**, **CAEP**, and **Universal Logout**.
- **Interactive Threat Signals**:
  - 🟠 *EDR / Cloudflare WARP Posture Change*: Inject a CAEP `device-compliance-change` Security Event Token (SET).
  - 🔴 *Session Cookie Hijack / Impossible Travel*: Replay an active session from a high-risk ASN/Geo mid-session.
  - 🔴 *VIP Entity Risk Surge*: Elevate Entity Risk to `CRITICAL`.
- **Visual Response**: Watch the **Entity Risk Gauge** trigger step-up WebAuthn Passkey challenges on medium risk, or execute **Universal Logout** on critical risk—terminating active sessions across Salesforce, AWS, Slack, and internal AI apps within seconds.

#### ⑦ `/cloudflare-sase` — CASB & SASE using Cloudflare One
- **Thesis**: Converged Zero Trust network edge (SWG + ZTNA + Inline/API CASB) governing workforce and local AI agent traffic.
- **Interactive Scenarios**:
  1. 🟢 *Sanctioned AI Access via Managed WARP Device* $\to$ passes device posture and inline DLP.
  2. 🔴 *Shadow AI File Upload Block* $\to$ SWG blocks upload of `q4-forecast.xlsx` to an unsanctioned public LLM.
  3. 🔴 *Inline GenAI Prompt DLP* $\to$ HTTP inspection blocks a prompt containing an AWS key (`AKIA...`) or customer SSN before it leaves the edge.
  4. 🟠 *Unmanaged BYOD ZTNA Block* $\to$ Toggling off WARP posture blocks access to internal apps.
  5. 🟡 *API-Driven CASB Scan* $\to$ Detects publicly exposed Google Drive secrets and missing GitHub branch protections with 1-click Terraform fixes.

#### ⑧ `/agent-kill-switch` — Agentic Kill Switch & Runtime Containment
- **Thesis**: Millisecond circuit breakers and cascade revocation when an autonomous agent hits an indirect prompt injection or runaway loop.
- **Tripwires & 3-Tier Containment Controls**:
  - **Automated Tripwires**:
    - 🔴 *Canary Record Trap*: Poisoned support ticket tricks agent into reading `CUST-CANARY-999` $\to$ auto-trips containment.
    - 🔴 *Velocity / Cost Circuit Breaker*: Runaway retry loop (>5 calls/sec) auto-freezes the agent.
  - **Tactile Kill Switches**:
    - 🟡 **Tier 1 (Surgical Tool Freeze)**: Strip write/mutating MCP tools; downgrade agent to read-only.
    - 🟠 **Tier 2 (Identity Quarantine)**: Revoke OBO / ID-JAG tokens + attach AWS IAM `Deny-All` session policy.
    - 🔴 **Tier 3 (Global Fleet Circuit Breaker)**: Drop all agent gateway traffic at the edge and freeze HITL release callbacks.

#### ⑨ `/supply-chain` — Supply Chain Risk (Path-to-Production Protection)
- **Thesis**: End-to-end verification from developer commit to runtime admission across code, dependencies, and AI artifacts (**AI-BOM**).
- **Interactive 5-Gate Pipeline**:
  1. **Gate 1 (Source Integrity)**: Signed commits + branch protection.
  2. **Gate 2 (SCA & AI-BOM Verification)**: Validates lockfile hashes, blocks typosquatted MCP server packages, and verifies the **CycloneDX AI-BOM** (pinning model ID, system prompt SHA-256 digest, and tool schema hash).
  3. **Gate 3 (Hermetic OIDC Build)**: Ephemeral GitHub Actions runner using OIDC federation (zero static cloud keys).
  4. **Gate 4 (SLSA Level 3 & Sigstore Cosign)**: Keyless signing bound to workflow OIDC identity, logged to Rekor.
  5. **Gate 5 (Runtime Admission Controller)**: Rejects any container, function, or prompt bundle whose Cosign signature, SLSA provenance, or AI-BOM digest fails verification.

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
│   ├── pages/                          # 9 route views (/jml, /okta-id-jag, /agent-kill-switch, etc.)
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
- **DELETE / HIBERNATE**: Any live cloud showcase stack can be torn down via `terraform destroy` at any time while `0trust.dev` continues serving all 9 interactive Guided Sandbox experiences at **$0.00 cost**.
