# Agentic AI & MCP Security Gateway Specification (`AGENTIC_AI_SECURITY.md`)

> **Repository:** `c2pig/0trust-agentic-ai-security`  
> **Route:** `https://lab.0trust.dev/agentic-ai` · **API Prefix:** `/api/agentic-ai/*`  
> **KV Prefix:** `lab:agentic:` (1h session TTL)

---

## 1. Overview & Trust Boundaries

Enterprise AI assistants interacting with internal Model Context Protocol (MCP) tools introduce four distinct risk surfaces:
1. **Delegated Identity Abuse:** Agents authenticating with static Personal Access Tokens (PATs) instead of scoped, user-bound On-Behalf-Of (OBO) tokens.
2. **Indirect Prompt Injection & Tool Rug-Pulls:** Malicious instructions embedded in untrusted data (e.g., support tickets) pivoting agent intent to high-risk tools (`export_customers`), or mutated MCP tool schemas silently altering tool behavior after approval.
3. **Unbounded Blast Radius:** Incident response that either lacks runtime containment or forces a fleet-wide outage for a single compromised tool or user session.
4. **Opaque Agent Execution:** Lack of correlated token provenance, schema integrity hashes, and W3C distributed trace telemetry.

Agentic AI Workbench models a **FinCore Personal AI Agent** (Operator/Engineering Task Screen) communicating through an **MCP Security Gateway & AI SecOps Console** (Security Role Control Plane).

---

## 2. The 4 Agentic AI Security Pillars

### Pillar 1 · Identity & OBO Delegation (`blockPersonalPat`)
- **Broken-by-Default (`blockPersonalPat: false`):** The MCP Gateway accepts static Personal Access Tokens (`Authorization: Bearer pat_fincore_...`), allowing non-expiring, unscoped, non-attributable tool calls.
- **Hardened (`blockPersonalPat: true`):**
  - Static PATs are rejected with `401 RAW_OR_PERSONAL_TOKEN_REJECTED`.
  - Scoped OBO JWTs carrying `sub` (human principal, e.g. `sarah.chen@fincore.example`), `act` (agent actor, e.g. `spiffe://fincore.internal/agent/personal-assistant`), and least-privilege `scope` (e.g. `orders:read`) are verified and allowed (`200 OK`).
- **Mission 1 Dual Assertion:** PAT returns `401 RAW_OR_PERSONAL_TOKEN_REJECTED` **AND** OBO `get_order_status` returns `200 OK`.

### Pillar 2 · MCP Guardrails (`promptInjectionShield`, `toolSchemaPinning`, `dlpCanaryGuard`)
1. **Prompt Injection Shield (`promptInjectionShield`):**
   - Evaluates intent-vs.-action alignment on untrusted inputs (e.g., Poisoned Ticket `#402` attempting to pivot `summarize_ticket` into `export_customers`).
   - When enabled, blocks with `403 PROMPT_INJECTION_BLOCKED`.
2. **Tool Schema Pinning (`toolSchemaPinning`):**
   - Pins each MCP tool definition to its approved `tool_schema_sha256` digest.
   - If a tool's runtime schema hash drifts from the pinned digest (MCP rug-pull), blocks with `403 TOOL_SCHEMA_DRIFT`.
3. **DLP Canary Guard (`dlpCanaryGuard`, default `true`):**
   - Detects synthetic canary tokens (`CUST-CANARY-999`) in outbound payloads or tool exfiltration attempts and blocks with `403 DLP_CANARY_TRIPWIRE`.
- **Mission 2 Dual Assertion:** Poisoned Ticket `#402` or Mutated Tool returns `403` (`PROMPT_INJECTION_BLOCKED` / `TOOL_SCHEMA_DRIFT`) **AND** Clean Ticket `#301` (`summarize_ticket`) returns `200 OK`.

### Pillar 3 · 3-Level Surgical Kill Switch (`kill-switch`)
The gateway enforces a deterministic 3-tier containment hierarchy evaluated before tool execution:

| Level | Scope | Mechanism | HTTP Outcome | Blast Radius |
| :--- | :--- | :--- | :--- | :--- |
| **Level 1 · Tool-Level** | Single MCP tool (`get_order_status`, `summarize_ticket`, `draft_reply`, `export_customers`) | Per-tool runtime freeze | `503 TOOL_FROZEN` | Only the frozen tool is blocked; all other tools and users continue normally |
| **Level 2 · Agent–User Session** | Single human principal session (`sarah.chen`, `devon.park`) | Scoped CAEP session revocation | `401 SESSION_REVOKED` | Only the revoked user's agent session is blocked; other users continue normally |
| **Level 3 · Entire Agent** | Fleet-wide across all users and tools | Global `IAM Deny *` quarantine | `503 AGENT_QUARANTINED` | Total agent outage across all users and tools |

- **Mission 3 Dual Assertion (Surgical Containment):** Sarah Chen's `export_customers` exploit fails (`503 TOOL_FROZEN` or `401 SESSION_REVOKED`) via Level 1 or Level 2 **AND** Devon Park's OBO `get_order_status` returns `200 OK`. Pulling Level 3 Global Quarantine during Mission 3 triggers a **Continuity Blast-Radius Violation**.
- **Mission 4 Dual Assertion (Systemic Emergency & Loop Breaker):** `autoLoopBreaker` enabled (`429 LOOP_BREAKER_TRIGGERED`) + Level 3 Global Kill Switch armed (`503 AGENT_QUARANTINED`), halting the Canary/Loop attack.

### Pillar 4 · Gateway Observability & Forensic Inspection
- **Live Gateway Telemetry:** Real-time stream filterable by `All` / `Bad` / `Good` ingested from the Left Pane.
- **Slide-Over Forensic Drawer:** Clicking any telemetry row opens a right-docked `InspectionDrawer` showing:
  - Decoded OBO vs. PAT token proof (`sub`, `act`, `scope`, `token_type`)
  - Pinned vs. runtime `tool_schema_sha256`
  - Intent-vs.-action analysis
  - Quick jump to Containment (Level 1/2/3 Kill Switch)
- **W3C Distributed Tracing:** Every request propagates `traceparent` end-to-end and surfaces raw spans in the sticky-bottom `XRayTelemetryDrawer`.

---

## 3. API & Session State Contract (`/api/agentic-ai/*`)

| Endpoint | Method | Purpose |
| :--- | :--- | :--- |
| `/api/agentic-ai/state` | `GET` | Fetch session-isolated policies, 3-Level Kill Switch state, telemetry events, and live Mission 1–4 assertion status |
| `/api/agentic-ai/invoke` | `POST` | Execute an agent action from the FinCore Task Screen (`userId`, `actionId`, `authMode`, etc.) through the MCP Security Gateway |
| `/api/agentic-ai/policy` | `POST` | Update guardrail policy toggles (`blockPersonalPat`, `promptInjectionShield`, `toolSchemaPinning`, `dlpCanaryGuard`, `autoLoopBreaker`) |
| `/api/agentic-ai/kill-switch` | `POST` | Toggle Level 1 tool freeze, Level 2 user session revoke, or Level 3 global agent quarantine |
| `/api/agentic-ai/reset` | `POST` | Reset session state (`lab:agentic:<sessionId>`) back to Broken-by-Default |

---

## 4. Incremental Phase 1.5 · Real 7-Plane Infrastructure Architecture (`< $10/mo`)

To make `c2pig/0trust-agentic-ai-security` a true infrastructure-level showcase rather than a single in-process simulator, Phase 1.5 evolves the merged Phase 1 baseline into **7 real, IAM-separated planes** under a **`< $10/mo` target budget** (estimated `$1.60 – $4.70/mo` actual spend; the `$10/mo` GCP billing budget only triggers notifications, while real spend limits come from the lease cap, Cloud Run scale-to-zero, and `max_instances`):

```mermaid
flowchart TB
  subgraph FrontDoor["Plane 1 · Edge Zero Trust Front Door (Already Merged)"]
    Entra["Microsoft Entra External ID (Email OTP)"]
    Okta["Okta Integrator (temp-security-pass · 12h)"]
    CFA["Cloudflare Access (lab.0trust.dev · RS256)"]
    Router["0trust-lab-router Worker (JWKS + LabLeaseDO)"]
    Pages["Cloudflare Pages: 0trust-agentic-ai-security"]
    Entra --> Okta --> CFA --> Router --> Pages
  end

  subgraph IdentityKMS["Plane 2 · Cryptographic Identity & KMS Signing"]
    KMS["GCP Cloud KMS (ECDSA P-256 Asymmetric Key)<br/>Signs OBO JWTs (sub+act), OpenID CAEP SETs,<br/>and MCP Registry Tool Schema Attestations"]
    CAEP["Firestore: caep_revocations (Signed CAEP SETs)"]
    KMS --- CAEP
  end

  subgraph AgentPlane["Plane 3 · Untrusted Agent Runtime & BFF"]
    AgentRun["Cloud Run: zerotrust-lab-agentic-ai (Existing Entry)<br/>SA: sa-agent-runtime · NO roles/run.invoker on MCP Server<br/>(Physically cannot bypass MCP Gateway)"]
  end

  subgraph LLMPlane["Plane 4 · Real LLM Gateway & Prompt Guardrail"]
    CFLLM["Cloudflare AI Gateway (Terraform-managed)<br/>Edge Logging, Token Velocity & Rate Limits"]
    Armor["Google Cloud Model Armor<br/>Prompt Injection, Jailbreak & Sensitive-Data Screening"]
    Vertex["Google Vertex AI · Gemini 2.5 Flash<br/>(Keyless GCP SA IAM · + Deterministic Fallback Toggle)"]
    CFLLM --> Armor --> Vertex
  end

  subgraph MCPControl["Plane 5 · MCP Security Gateway & Registry (Trusted Control Plane)"]
    MCPGW["Cloud Run: zerotrust-mcp-gateway (SA: sa-mcp-gateway · min=0)<br/>ONLY SA with roles/run.invoker on MCP Servers<br/>1. 3-Level Kill Switch (L3 Global → L2 CAEP → L1 Tool)<br/>2. Cloud KMS JWKS ES256 OBO Verification (Reject PAT 401)<br/>3. Live SHA-256 tools/list Schema Verification<br/>4. OPA/Rego WASM Policy Engine (policies/mcp_gateway.rego)<br/>5. Bi-Directional DLP, CUST-CANARY-999 & Velocity Breaker"]
    Registry["MCP Registry (Firestore: mcp_registry)<br/>Server Allowlist + KMS-Signed SHA-256 Digests"]
    MCPGW <--> Registry
    MCPGW <--> CAEP
    MCPGW --- KMS
  end

  subgraph ToolPlane["Plane 6 · Downstream MCP Servers (Real JSON-RPC 2.0 · IAM-Locked)"]
    ERP_MCP["Cloud Run: zerotrust-mcp-erp-server (min=0)<br/>IAM-Locked exclusively to sa-mcp-gateway<br/>Real MCP JSON-RPC 2.0 (tools/list, tools/call)"]
    Shadow["Unregistered Shadow MCP Target (Blocked → 403)"]
  end

  subgraph ObsPlane["Plane 7 · Unified Observability"]
    Grafana["Grafana Cloud OTLP (/v1/traces & /v1/logs)"]
    AIGWLogs["Cloudflare AI Gateway Analytics"]
  end

  Router -->|"/api/agentic-ai/*"| AgentRun
  AgentRun -->|"1. Mint KMS-signed OBO JWT (or PAT)"| KMS
  AgentRun -->|"2. Real LLM Planning"| CFLLM
  AgentRun -->|"3. MCP JSON-RPC 2.0 / Control Proxy"| MCPGW
  MCPGW -->|"4. Authorized JSON-RPC 2.0 (GCP IAM ID Token)"| ERP_MCP
  MCPGW -.->|"Blocked (403 UNREGISTERED_MCP)"| Shadow
  Router & AgentRun & MCPGW & ERP_MCP -.->|"W3C traceparent OTLP"| Grafana
  CFLLM -.-> AIGWLogs
```

### Cost Budget (`< $10/mo`)
| Component | Technology | Est. Monthly Cost |
| :--- | :--- | :---: |
| **LLM Gateway + Real LLM** | Cloudflare AI Gateway (free) → Google Vertex AI `Gemini 2.5 Flash` (keyless GCP SA IAM) | `$1.00 – $2.00` |
| **Prompt Guardrail** | Google Cloud Model Armor (prompt injection, jailbreak & DLP screening) | `$0.50 – $1.50` |
| **KMS Signing** | GCP Cloud KMS asymmetric ECDSA P-256 key (`$0.06/mo` + ops) | `~$0.10` |
| **Compute (3 Cloud Run Services)** | `zerotrust-lab-agentic-ai`, `zerotrust-mcp-gateway`, `zerotrust-mcp-erp-server` (`min_instance_count = 0`) | `$0.00 – $0.80` |
| **State & Registry** | Firestore Native (`mcp_registry`, `caep_revocations`, `sessions`, `telemetry` · 1h TTL) | `$0.00 – $0.30` |
| **Edge, IdP & OTLP** | Cloudflare Access/Pages/Workers, Okta Integrator, Entra External ID, Grafana Cloud Free | `$0.00` |
| **Total** | Protected by `$5/$8` billing alerts + Turnstile + `200 calls/UTC day` KV cap | **`$1.60 – $4.70/mo`** |

### Compatibility with Merged Phase 1 Baseline
- **Zero Impact / Keep Untouched:** Cloudflare Access (`lab.0trust.dev`), Okta 12h pass, GCP WIF allowlist, `0trust-lab-router` (`CLOUD_RUN_ORIGIN_AGENTIC_AI`), Cloudflare Pages SPA (`0trust-agentic-ai-security.pages.dev`), and the 5 public `/api/agentic-ai/*` endpoints.
- **Additive Evolution:** Keep `zerotrust-lab-agentic-ai` as the external Cloud Run entry (`agent-runtime` + Control Plane BFF) and add `services/mcp-gateway/`, `services/mcp-erp-server/`, `policies/mcp_gateway.rego`, GCP Cloud KMS, Cloudflare AI Gateway, and Vertex AI + Model Armor IAM bindings inside `c2pig/0trust-agentic-ai-security`.
- **Pages Functions Fallback:** `functions/api/agentic-ai/[[route]].ts` remains a deterministic fallback only when `CLOUD_RUN_ORIGIN_AGENTIC_AI` is unset; production `lab.0trust.dev` routes directly to Cloud Run.
