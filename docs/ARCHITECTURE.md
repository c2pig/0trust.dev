# 0trust.dev Architecture Diagrams

This document is kept automatically synchronized with `src/`, `functions/`, `infra/`, and `.github/workflows/`.

---

## 1. Web Application & UX Flow (`0trust.dev`)

Clean light-mode portfolio hub leading into title-only interactive labs governed by [`docs/LAB_UX_STANDARD.md`](LAB_UX_STANDARD.md) (4-Zone Shell + 4-Phase Cognitive Learning Arc).

```mermaid
flowchart LR
    subgraph Hub ["Portfolio Hub (HomePage.tsx — Title-Only Cards)"]
        Hero["Hero: Safe AI Agents for Enterprise Business"]
        Agentic["Controlled AI Financial & Business Actions (/agentic-transaction)"]
        Workforce["Workforce Identity Lifecycle & 15m JIT (/workforce-journey)"]
        DataByok["Data Classification, Masking & BYOK Crypto-Shredding (/data-byok)"]
        Resilience["Chaos & Cyber Resilience Tabletop Simulator (/resilience-tabletop)"]
        CaseStudy["AI Supply Chain & Emergency Kill Switch (Case Study Modal)"]
    end

    subgraph Lab ["Target 4-Zone Lab Standard (LAB_UX_STANDARD.md)"]
        Header["Zone 1: Title-Only Header + Responsive 4-Phase Stepper"]
        MentalModel["Zone 2: Live Mental-Model Strip + Inline Non-Blocking Inspector"]
        Workspace["Zone 3: 2-Column Workspace (Unconfigured/Risky Controls | Live Proof & Debrief)"]
        Telemetry["Zone 4: Sticky Bottom Telemetry Drawer (Audit Feed + W3C/JSON Proof)"]
    end

    Hero -->|"Try Live Interactive Lab"| Header
    Agentic --> Header
    Workforce --> Header
    DataByok --> Header
    Resilience --> Header
    Header --> MentalModel --> Workspace
    Workspace -.-> Telemetry
    Header -->|"Back to Portfolio"| Hero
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
