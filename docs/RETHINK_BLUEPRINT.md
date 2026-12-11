# `0trust.dev` Rebuild Blueprint (`RETHINK_BLUEPRINT.md`)

> **Status:** Locked (Phase 1 Active)  
> **Scope:** Two-layer parallel architecture (`0trust.dev` / `lab.0trust.dev`), 9→4 Workbench consolidation, Broken-by-Default Missions, Adaptive Split-View UX contract, and Phase 1–4 strangler-fig retirement plan.  
> **Non-Negotiable:** Legacy `0trust.dev` and `lab.0trust.dev/*` (plus all 9 `c2pig/0trust-lab-*` repositories) remain 100% untouched throughout parallel rollout.

---

## 1. Strategic Architecture: Two-Layer Parallel Rollout

| Layer | Legacy Production (Frozen) | Rebuilt Parallel Surface | Responsibility |
| :--- | :--- | :--- | :--- |
| **Layer 1 · Portfolio & Entry** | `https://0trust.dev` | `https://0trust.dev` | Executive narrative, Workbench catalog, architecture overview, and Okta Security Pass onboarding |
| **Layer 2 · Interactive Workbenches** | `https://lab.0trust.dev/<slug>` | `https://lab.0trust.dev/<workbench>` | Standalone interactive security workbenches routed by `0trust-lab-router` with Cloudflare Access (`X-Verified-User-*`) and W3C `traceparent` |

Both layers share the canonical `@c2pig/lab-shell` design system (`#f8fafc` canvas, `#ffffff` surfaces, `#0f172a` dark security bars & code blocks, semantic emerald/amber/crimson/blue pills, and gentle low-contrast semantic section headers: Ops/Eng Task Screen `--surface-header-ops-bg: #dbeafe` with `#2563eb` top accent vs. Security Control Plane `--surface-header-sec-bg: #d1fae5` with `#059669` top accent) and `@c2pig/lab-runtime` server/state primitives.

---

## 2. 9 → 4 Workbench Consolidation

To eliminate overlapping micro-labs and unify end-to-end security narratives, the 9 legacy labs consolidate into **4 Workbench Workbenches**:

| Workbench | Route (`lab.0trust.dev/*`) | Repository | Consolidates Legacy Labs | Core Narrative |
| :--- | :--- | :--- | :--- | :--- |
| **Agentic AI Workbench · Agentic AI & MCP Security Gateway** | `/agentic-ai` | `c2pig/0trust-agentic-ai-security` | Lab 2 (`agentic-transaction`) + Lab 3 (`secops-resilience`) | OBO delegation vs. static PATs, indirect prompt injection & tool rug-pull defense, 3-Level Kill Switch, and live gateway forensics |
| **Workforce Identity Workbench · Workforce Identity & Zero Standing Privilege** | `/workforce-identity` | `c2pig/0trust-workforce-identity` | Lab 1 (`workforce-journey`) + Lab 9 (`resilience-tabletop`) | SCIM 2.0 JML & SoD, 15m JIT PAM elevation, CAEP Universal Logout, and break-glass continuity |
| **DevSecOps & Supply Chain Workbench · Cloud-Native DevSecOps & Supply Chain** | `/devsecops-supply-chain` | `c2pig/0trust-devsecops-supply-chain` | Lab 4 (`devsecops-gatekeeper`) + Lab 8 (`grc-compliance`) | OPA/Rego admission gates, Cosign + CycloneDX AI-BOM pinning, and drift-aware GRC evidence attestation |
| **SASE, Data & SecOps Workbench · SASE, Data Security & SecOps SOAR** | `/sase-data-secops` | `c2pig/0trust-sase-data-secops` | Lab 5 (`sase-tunnel`) + Lab 6 (`secops-soar`) + Lab 7 (`data-byok`) | Device-posture SASE tunnels, BYOK/DLP data classification, Sigma detections, and automated SOAR containment |

---

## 3. Broken-by-Default Missions & Dual Assertions

Every Workbench launches in a **Broken-by-Default** posture where insecure behaviors succeed until the Security Role hardens the control plane.

### Dual-Assertion Contract
A mission passes **only** when **both** assertions are verified live against the backend API after hardening:
1. **Security Assertion (Deny Bad):** The exploit, insecure credential, or policy violation is deterministically blocked with the exact security status/error code (e.g., `401 RAW_OR_PERSONAL_TOKEN_REJECTED`, `403 PROMPT_INJECTION_BLOCKED`, `503 TOOL_FROZEN`).
2. **Continuity Assertion (Allow Good):** Legitimate business workflows continue returning `200 OK` without collateral outage. Over-blocking (e.g., pulling a fleet-wide Level 3 Global Kill Switch during a surgical single-tool incident) explicitly triggers a **Continuity Blast-Radius Violation** and fails the mission.

---

## 4. Adaptive Split-View & Strict Role Separation Contract

### Strict Role Separation
- **Left Pane — Operator / Engineering Task Screen:** Emits both **Good** and **Bad** security events from real-world user personas (e.g., `Sarah Chen`, `Devon Park`) to the gateway.
- **Right Pane — Security Role Control Plane:** Product-clone console (Cloudflare AI Gateway + Datadog Cloud SIEM aesthetic in `0trust.dev` tokens). Contains telemetry, guardrail policy toggles, and containment switches.
- **Prohibited Anti-Patterns:**
  - ZERO self-inflicted "simulate attack" / "inject" buttons inside the Control Plane.
  - ZERO auto-pop `driver.js` tours.
  - ZERO synthetic `Phase 1–4` or `[Trap Default]` labels.

### Adaptive Layout
- **Desktop (`>= 1280px`):** Side-by-side Split View (Task Screen left + Control Plane right) with a 1-click header toggle: `Split View` | `Agent Only` | `Control Plane Only`.
- **Narrow / Mobile (`< 1280px`):** `RoleSwitcherBar` tabs with live alert badges switching cleanly between the Task Screen and Control Plane.
- **Identity Personalization:** Control Plane header personalizes from verified Cloudflare Access identity (`{ActualUserName} · AI Security Consultant (You)`).

---

## 5. Operating Cost Budget (`< $10/mo`)

The strict `$0/mo` constraint is replaced by a **`< $10/mo` target budget** (estimated **`$1.60 – $4.70/mo`** real spend). Note that the `$10/mo` GCP billing budget only sends threshold alert notifications (it does not disable billing); actual spend limits come from Cloudflare Turnstile, `0trust-lab-router`'s `200 calls/UTC day` `LabLeaseDO` circuit breaker, Cloud Run scale-to-zero, and `max_instances` bounds. This unlocks real LLM inference (**Vertex AI `Gemini 2.5 Flash`**), real prompt-injection screening (**Google Cloud Model Armor**), hardware-backed **GCP Cloud KMS (ECDSA P-256)** signing keys, and multi-service Cloud Run IAM isolation.

---

## 6. Strangler-Fig Retirement Plan (Phases 1–4)

1. **Phase 1 (Baseline Complete) + Phase 1.5 (Incremental Real 7-Plane Infra Upgrade):**
   - *Phase 1 Baseline (Merged):* `c2pig/0trust-agentic-ai-security` deployed at `lab.0trust.dev/agentic-ai` with Cloudflare Access (`Okta temp-security-pass`), `0trust-lab-router` (`CLOUD_RUN_ORIGIN_AGENTIC_AI`), Split-View SPA, and 4 Broken-by-Default Missions. Legacy `0trust.dev` and `lab.0trust.dev/*` remain 100% untouched.
   - *Phase 1.5 (Next):* Upgrade `c2pig/0trust-agentic-ai-security` in place (zero breaking changes to edge routing, Cloudflare Access, or public `/api/agentic-ai/*` contract) to the real 7-plane architecture in [`AGENTIC_AI_SECURITY.md`](AGENTIC_AI_SECURITY.md) (Cloudflare AI Gateway → Vertex AI `Gemini 2.5 Flash` + Model Armor, GCP Cloud KMS ES256 signing, Firestore `mcp_registry`, OPA/Rego WASM, signed OpenID CAEP SETs, and IAM-locked `zerotrust-mcp-gateway` + `zerotrust-mcp-erp-server`).
2. **Phase 2:** Build and ship **Workforce Identity Workbench** & **DevSecOps & Supply Chain Workbench** at `lab.0trust.dev/*` per [`WORKBENCHES_2_3_4_ARCHITECTURE.md`](WORKBENCHES_2_3_4_ARCHITECTURE.md), plus `0trust.dev` public Executive Architecture Story and `lab.0trust.dev/` landing page.
3. **Phase 3:** Build and ship **SASE, Data & SecOps Workbench** at `lab.0trust.dev/*` per [`WORKBENCHES_2_3_4_ARCHITECTURE.md`](WORKBENCHES_2_3_4_ARCHITECTURE.md) (including GCP Cloud DLP + Tines Free SOAR webhook with fallback) and run full end-to-end validation across all 4 Workbenches.
4. **Phase 4 (Cutover & Retirement):** Cutover (completed): `lab.0trust.dev` now serves the workbenches and the legacy labs live on `old-lab.0trust.dev`; (with 301 redirects from legacy lab slugs to their consolidated Workbenches), then archive legacy `0trust-lab-*` repos.
