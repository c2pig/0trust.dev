# Agentic AI & MCP Security Gateway Specification (`AGENTIC_AI_SECURITY.md`)

> **Flagship:** Flagship 1 (`c2pig/0trust-flagship-agentic-ai`)  
> **Route:** `https://new-lab.0trust.dev/agentic-ai` · **API Prefix:** `/api/agentic-ai/*`  
> **KV Prefix:** `flagship1:agentic:` (1h session TTL)

---

## 1. Overview & Trust Boundaries

Enterprise AI assistants interacting with internal Model Context Protocol (MCP) tools introduce four distinct risk surfaces:
1. **Delegated Identity Abuse:** Agents authenticating with static Personal Access Tokens (PATs) instead of scoped, user-bound On-Behalf-Of (OBO) tokens.
2. **Indirect Prompt Injection & Tool Rug-Pulls:** Malicious instructions embedded in untrusted data (e.g., support tickets) pivoting agent intent to high-risk tools (`export_customers`), or mutated MCP tool schemas silently altering tool behavior after approval.
3. **Unbounded Blast Radius:** Incident response that either lacks runtime containment or forces a fleet-wide outage for a single compromised tool or user session.
4. **Opaque Agent Execution:** Lack of correlated token provenance, schema integrity hashes, and W3C distributed trace telemetry.

Flagship 1 models a **FinCore Personal AI Agent** (Operator/Engineering Task Screen) communicating through an **MCP Security Gateway & AI SecOps Console** (Security Role Control Plane).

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
| `/api/agentic-ai/reset` | `POST` | Reset session state (`flagship1:agentic:<sessionId>`) back to Broken-by-Default |
