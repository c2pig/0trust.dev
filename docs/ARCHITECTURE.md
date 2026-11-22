# 0trust.dev Architecture Diagrams

This document is kept automatically synchronized with `src/`, `functions/`, `infra/`, and `.github/workflows/`.

---

## 1. Web Application & UX Flow (`0trust.dev`)

Clean light-mode portfolio hub leading into title-only adaptive labs governed by [`docs/EXPERIENCE_BLUEPRINT.md`](EXPERIENCE_BLUEPRINT.md) (4 Adaptive Learning Archetypes + Sticky Bottom X-Ray Telemetry Drawer).

```mermaid
flowchart LR
    subgraph Hub ["Portfolio Hub (HomePage.tsx — Title-Only Cards)"]
        Hero["Hero: Safe AI Agents for Enterprise Business"]
        Agentic["Controlled AI Financial Actions (/agentic-transaction)"]
        Workforce["Workforce Identity Lifecycle (/workforce-journey)"]
        DataByok["Data Classification, Masking & BYOK Crypto-Shredding (/data-byok)"]
        Resilience["Chaos & Cyber Resilience Tabletop Simulator (/resilience-tabletop)"]
        CaseStudy["AI Supply Chain & Emergency Kill Switch (Case Study Modal)"]
    end

    subgraph Lab ["Adaptive Lab Shell (EXPERIENCE_BLUEPRINT.md)"]
        Header["Title-Only Header + Adaptive Nav (Role Switcher / War Room / POE)"]
        Canvas["Adaptive Workplace Canvas (Archetypes A–D · Normal Document Scroll)"]
        Telemetry["Sticky Bottom X-Ray Telemetry Drawer (Audit Feed + Live Decoded Proof)"]
    end

    Hero -->|"Try Live Interactive Lab"| Header
    Agentic --> Header
    Workforce --> Header
    DataByok --> Header
    Resilience --> Header
    Header --> Canvas
    Canvas -.-> Telemetry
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
        Pages["Cloudflare Pages (React Static Bundle + src/shell/ + src/contracts/labManifest.ts + ObservabilityBar.tsx)"]
        MW["Middleware: functions/api/_middleware.ts (Portable W3C traceparent + JWT Redactor + OTLP)"]
        FnLab1["Lab 1 APIs: /api/workforce-journey/{config, login-provision, jit-submit, jit-decision, request-jit (compat), protected-call, logout, entra/login, entra/callback}"]
        FnLab2["Lab 2 APIs: /api/agentic-transaction/{exchange, execute, approve}"]
        FnLab7["Lab 7 API: /api/data-byok/tokenize (Edge DLP + WebCrypto Envelope + BYOK KEK Revoke)"]
        FnLab9["Lab 9 API: /api/resilience/probe-delete (R2 Object Lock COMPLIANCE WORM Probe)"]
        FnState["Pages Function: /api/state"]
        FnReset["Pages Function: /api/admin/reset"]
        IdP["Pluggable IdpAdapter (Edge WebCrypto / Entra External ID + Graph + pam-api)"]
        KV["Workers KV (STATE_KV: playground + lab1:dir + lab1:jit-req + lab1:revoked + lab2:agentic + lab2:cap + lab7:byok + lab9:resilience)"]
    end

    Deploy --> Pages
    TF --> DNS
    TF --> Pages
    TF --> KV
    DNS --> Pages
    Pages --> MW
    MW --> FnLab1
    MW --> FnLab2
    MW --> FnLab7
    MW --> FnLab9
    MW --> FnState
    MW --> FnReset
    FnLab1 --> IdP
    IdP <--> KV
    FnLab2 <--> KV
    FnLab7 <--> KV
    FnLab9 <--> KV
    FnState <--> KV
    FnReset --> KV
    ResetWF --> FnReset
```

> **Lab 1 Compatibility Note:** `/api/workforce-journey/request-jit` remains intact for backward compatibility alongside the 2-step `jit-submit` / `jit-decision` approval queue backed by `STATE_KV` (`lab1:jit-req:<sid>:<reqId>`).

---

## 3. Zoom-In Lab Architectures (Lab + `managed-infrastructure`)

| Lab Route | Status | Deep-Dive Architecture |
| :--- | :--- | :--- |
| **`lab.0trust.dev/workforce-journey`** | **Live (Lab 1 · 3-Seat Role-Play: Maya Lin, Marcus Chen, Priya Nair)** | [`docs/diagrams/workforce_journey_blueprint_topdown.svg`](diagrams/workforce_journey_blueprint_topdown.svg) · [`docs/diagrams/workforce_journey_platform_capability_zoomin.svg`](diagrams/workforce_journey_platform_capability_zoomin.svg) |
| **`lab.0trust.dev/agentic-transaction`** | **Live (Lab 2 · 3-Seat Role-Play + POE Gate: Sarah Chen, Marcus Thorne, Elena Vance)** | [`docs/labs/agentic-transaction.md`](labs/agentic-transaction.md) |
| **`lab.0trust.dev/secops-resilience`** | Case Study (Lab 3) | *Planned (`docs/labs/secops-resilience.md`)* |
| **`lab.0trust.dev/data-byok`** | **Live (Lab 7 · 3-Seat Role-Play: Mei-Ling Tan, Devon Park, Elena Rostova)** | [`docs/labs/data-byok.md`](labs/data-byok.md) · [`docs/diagrams/data_byok_architecture.svg`](diagrams/data_byok_architecture.svg) |
| **`lab.0trust.dev/resilience-tabletop`** | **Live (Lab 9 · 2-Seat Incident War Room: Alex Rivera, Morgan Vance)** | [`docs/labs/resilience-tabletop.md`](labs/resilience-tabletop.md) · [`docs/diagrams/resilience_tabletop_architecture.svg`](diagrams/resilience_tabletop_architecture.svg) |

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
