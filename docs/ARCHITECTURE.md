# 0trust.dev Architecture Diagrams

This document is kept automatically synchronized with `src/`, `functions/`, `infra/`, and `.github/workflows/`.

---

## 1. Web Application & UX Flow (`0trust.dev`)

Clean light-mode portfolio hub leading into a focused, progressive-disclosure 3-step interactive lab.

```mermaid
flowchart LR
    subgraph Hub ["Portfolio Hub (HomePage.tsx)"]
        Hero["Hero: Safe AI Agents for Enterprise Business"]
        VS1["Value Stream 1 Card: Controlled AI Financial Actions"]
        VS2["Value Stream 2: Workforce & Shadow AI Case Study Modal"]
        VS3["Value Stream 3: AI Supply Chain & Kill Switch Modal"]
        Outcomes["Business Outcomes & Risk Reduction Cards"]
        Connect["Leadership & Partnership Connect Modal"]
    end

    subgraph Lab ["Interactive Lab (/agentic-transaction)"]
        Header["Focused Header: Back to Portfolio | Guided Walkthrough | Reset"]
        Mission["Mission Storyboard Banner (Goal + Current Order)"]
        Step1["Step 1: Scoped AI Access (Animated Gates: WAITING -> CHECKING -> PASS/BLOCK)"]
        Step2["Step 2: Policy & Data Guardrails (Animated RBAC / DLP / Escalation)"]
        Step3["Step 3: Human Manager Approval (AI Advisory + Sign-Off)"]
        Proof["Expandable Technical Proof Drawer (JWT / JSON-RPC / SigV4)"]
        Audit["Live Security Audit Log (Right Pane + Trace Details)"]
    end

    Hero -->|"Try Live Interactive Lab"| Header
    VS1 -->|"Launch Lab Playground"| Header
    Header --> Mission --> Step1
    Step1 -->|"Next Step"| Step2
    Step2 -->|"Next Step"| Step3
    Step1 -.-> Audit
    Step2 -.-> Audit
    Step3 -.-> Audit
    Step1 -.-> Proof
    Step2 -.-> Proof
    Step3 -.-> Proof
    Step3 -->|"Back to Portfolio"| Hero
```

---

## 2. Hosting, Edge State & CI/CD Architecture

```mermaid
flowchart TD
    Dev["Developer / Agent PR"] -->|"Pull Request"| Check["diagram-check.yml (PR Drift Gate)"]
    Dev -->|"Merge to main"| Deploy["deploy.yml (Vite Build + Wrangler Direct Upload)"]
    InfraPR["Terraform Changes (infra/terraform/)"] -->|"Push / Dispatch"| TF["terraform.yml (Cloudflare Provider v5)"]
    Cron["Sunday 00:00 UTC Cron"] -->|"POST /api/admin/reset"| ResetWF["weekly-reset.yml"]

    subgraph Cloudflare ["Cloudflare Edge (0trust.dev)"]
        DNS["Cloudflare DNS (0trust.dev & www)"]
        Pages["Cloudflare Pages (React Static Bundle + ObservabilityBar.tsx)"]
        MW["Middleware: functions/api/_middleware.ts (W3C traceparent + JWT Redactor + OTLP)"]
        FnLab1["Lab 1 APIs: /api/workforce-journey/{config, login-provision, request-jit, protected-call, logout, entra/login, entra/callback}"]
        FnState["Pages Function: /api/state"]
        FnReset["Pages Function: /api/admin/reset"]
        IdP["Pluggable IdpAdapter (Edge WebCrypto / Entra External ID + Graph + pam-api)"]
        KV["Workers KV (STATE_KV: playground + lab1:dir + lab1:revoked)"]
    end

    Deploy --> Pages
    TF --> DNS
    TF --> Pages
    TF --> KV
    DNS --> Pages
    Pages --> MW
    MW --> FnLab1
    MW --> FnState
    MW --> FnReset
    FnLab1 --> IdP
    IdP <--> KV
    FnState <--> KV
    FnReset --> KV
    ResetWF --> FnReset
```

---

## 3. Zoom-In Lab Architectures (Lab + `managed-infrastructure`)

| Lab Route | Status | Deep-Dive Architecture |
| :--- | :--- | :--- |
| **`lab.0trust.dev/workforce-journey`** | **Live (Lab 1 · Focused Wizard)** | [`docs/diagrams/workforce_journey_blueprint_topdown.svg`](diagrams/workforce_journey_blueprint_topdown.svg) · [`docs/diagrams/workforce_journey_platform_capability_zoomin.svg`](diagrams/workforce_journey_platform_capability_zoomin.svg) |
| **`lab.0trust.dev/agentic-transaction`** | **Live (Lab 2)** | [`docs/labs/agentic-transaction.md`](labs/agentic-transaction.md) |
| **`lab.0trust.dev/secops-resilience`** | Case Study (Lab 3) | *Planned (`docs/labs/secops-resilience.md`)* |
| **`lab.0trust.dev/data-byok`** | **Live (Lab 7 · Focused Wizard)** | [`docs/labs/data-byok.md`](labs/data-byok.md) · [`docs/diagrams/data_byok_architecture.svg`](diagrams/data_byok_architecture.svg) |
| **`lab.0trust.dev/resilience-tabletop`** | **Live (Lab 9 · Focused Wizard)** | [`docs/labs/resilience-tabletop.md`](labs/resilience-tabletop.md) · [`docs/diagrams/resilience_tabletop_architecture.svg`](diagrams/resilience_tabletop_architecture.svg) |

---

## 4. 3-Tier SVG Architecture Diagrams (`docs/diagrams/`)

Maintained automatically per [`.gemini/skills/architecture-diagram-sync/SKILL.md`](../.gemini/skills/architecture-diagram-sync/SKILL.md):

1. **Overall Platform Capability Zoom-In (5-Layer Platform View)**  
   ![Overall Platform Capability Zoom-In](diagrams/platform_capability_zoomin.svg)

2. **Lab 1 Top-Down Blueprint (Experience → Platform → Shared Observability)**  
   ![Lab 1 Top-Down Blueprint](diagrams/workforce_journey_blueprint_topdown.svg)

3. **Lab 1 Platform Capability Zoom-In (with Repo Metadata)**  
   ![Lab 1 Platform Capability Zoom-In](diagrams/workforce_journey_platform_capability_zoomin.svg)

4. **Lab 7 Architecture — Edge DLP, WebCrypto Envelope & BYOK Crypto-Shredding (`/data-byok`)**  
   ![Lab 7 Data & BYOK Architecture](diagrams/data_byok_architecture.svg)

5. **Lab 9 Architecture — Chaos & Cyber Resilience Tabletop Simulator (`/resilience-tabletop`)**  
   ![Lab 9 Resilience Tabletop Architecture](diagrams/resilience_tabletop_architecture.svg)
