# 0trust.dev Architecture Diagrams

This document is kept automatically synchronized with `src/`, `functions/`, `infra/`, and `.github/workflows/`.

---

## 1. Web Application & UX Flow (`0trust.dev`)

Clean light-mode portfolio hub leading into title-only adaptive labs governed by [`docs/EXPERIENCE_BLUEPRINT.md`](EXPERIENCE_BLUEPRINT.md) (4 Adaptive Learning Archetypes + Sticky Bottom X-Ray Telemetry Drawer).

```mermaid
flowchart LR
    subgraph Hub ["Master Portfolio Hub (c2pig/0trust.dev — HomePage.tsx + labManifest.ts)"]
        Hero["Hero: Safe AI Agents for Enterprise Business"]
        Agentic["Controlled AI Financial Actions (lab.0trust.dev/agentic-transaction)"]
        Workforce["Workforce Identity Lifecycle (lab.0trust.dev/workforce-journey)"]
        SecopsRes["AI Supply Chain & Runtime Kill Switch (lab.0trust.dev/secops-resilience)"]
        DevSecOps["DevSecOps & Supply-Chain Gatekeeper (lab.0trust.dev/devsecops-gatekeeper)"]
        Sase["Zero-Trust SASE & Browser-to-Origin Tunnel (lab.0trust.dev/sase-tunnel)"]
        Soar["Live SecOps Detection & Automated SOAR (lab.0trust.dev/secops-soar)"]
        DataByok["Data Classification, Masking & BYOK Crypto-Shredding (lab.0trust.dev/data-byok)"]
        Grc["Continuous Compliance & BNM RMiT / ISO 27001 Mapper (lab.0trust.dev/grc-compliance)"]
        Resilience["Chaos & Cyber Resilience Tabletop Simulator (lab.0trust.dev/resilience-tabletop)"]
    end

    subgraph Lab ["Model 1 Standalone Lab Repos (c2pig/0trust-lab-* + @0trust/lab-shell)"]
        Header["Title-Only Header + Adaptive Nav (Role Switcher / War Room / POE)"]
        Canvas["Adaptive Workplace Canvas (Archetypes A–D · Normal Document Scroll)"]
        Telemetry["Sticky Bottom X-Ray Telemetry Drawer (Audit Feed + Live Decoded Proof)"]
    end

    Hero -->|"Try Live Interactive Lab"| Header
    Agentic --> Header
    Workforce --> Header
    SecopsRes --> Header
    DevSecOps --> Header
    Sase --> Header
    Soar --> Header
    DataByok --> Header
    Grc --> Header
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
    LabPush["0trust-lab-* main Push (lab.manifest.json / SVG)"] -->|"sync-to-hub.yml (repository_dispatch)"| SyncHub["sync-from-lab.yml (Manifest & Shell Gate)"]
    InfraPR["Terraform Changes (infra/terraform/)"] -->|"Push / Dispatch"| TF["terraform.yml (Cloudflare Provider v5)"]
    Cron["Sunday 00:00 UTC Cron"] -->|"POST /api/admin/reset"| ResetWF["weekly-reset.yml"]

    subgraph Cloudflare ["Cloudflare Edge (Model 1 Master Hub + lab.0trust.dev Router Worker + 9 Lab Pages Projects)"]
        DNS["Cloudflare DNS (0trust.dev, www, lab.0trust.dev)"]
        Router["Router Worker: 0trust-lab-router (workers/lab-router/ · lab.0trust.dev/* -> *.pages.dev)"]
        Pages["Master Hub Pages (c2pig/0trust.dev: HomePage + packages/lab-shell + labManifest.ts)"]
        MW["Portable Middleware: functions/api/_middleware.ts (W3C traceparent + JWT Redactor + OTLP)"]
        FnLab1["0trust-lab-workforce-journey: /workforce-journey & /api/workforce-journey/*"]
        FnLab2["0trust-lab-agentic-transaction: /agentic-transaction & /api/agentic-transaction/*"]
        FnLab3["0trust-lab-secops-resilience: /secops-resilience & /api/secops-resilience/*"]
        FnLab4["0trust-lab-devsecops-gatekeeper: /devsecops-gatekeeper & /api/devsecops-gatekeeper/*"]
        FnLab5["0trust-lab-sase-tunnel: /sase-tunnel & /api/sase-tunnel/*"]
        FnLab6["0trust-lab-secops-soar: /secops-soar & /api/secops-soar/*"]
        FnLab7["0trust-lab-data-byok: /data-byok & /api/data-byok/tokenize"]
        FnLab8["0trust-lab-grc-compliance: /grc-compliance & /api/grc-compliance/*"]
        FnLab9["0trust-lab-resilience-tabletop: /resilience-tabletop & /api/resilience/probe-delete"]
        FnReset["Master Hub Function: /api/admin/reset"]
        KV["Shared Workers KV (c2pig/managed-infrastructure STATE_KV + modules/cloudflare-pages-lab)"]
    end

    Deploy --> Pages
    TF --> DNS
    TF --> Pages
    TF --> KV
    DNS --> Pages
    DNS --> Router
    Router --> FnLab1
    Router --> FnLab2
    Router --> FnLab3
    Router --> FnLab4
    Router --> FnLab5
    Router --> FnLab6
    Router --> FnLab7
    Router --> FnLab8
    Router --> FnLab9
    Pages --> MW
    MW --> FnReset
    FnLab1 <--> KV
    FnLab2 <--> KV
    FnLab3 <--> KV
    FnLab4 <--> KV
    FnLab5 <--> KV
    FnLab6 <--> KV
    FnLab7 <--> KV
    FnLab8 <--> KV
    FnLab9 <--> KV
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
| **`lab.0trust.dev/secops-resilience`** | **Live (Lab 3 · 3-Seat War Room + POE: Kieran Patel, Nadia Morales, Morgan Vance)** | `0trust-lab-secops-resilience/docs/ARCHITECTURE.md` |
| **`lab.0trust.dev/devsecops-gatekeeper`** | **Live (Lab 4 · 2-Seat POE + Patch: Jordan Lee, Sora Takahashi)** | `0trust-lab-devsecops-gatekeeper/docs/ARCHITECTURE.md` |
| **`lab.0trust.dev/sase-tunnel`** | **Live (Lab 5 · 2-Seat POE + Patch: Samira Al-Mansoor, Carlos Mendez)** | `0trust-lab-sase-tunnel/docs/ARCHITECTURE.md` |
| **`lab.0trust.dev/secops-soar`** | **Live (Lab 6 · 2-Seat Incident War Room: Tyler Brooks, Amina Diallo)** | `0trust-lab-secops-soar/docs/ARCHITECTURE.md` |
| **`lab.0trust.dev/data-byok`** | **Live (Lab 7 · 3-Seat Role-Play: Mei-Ling Tan, Devon Park, Elena Rostova)** | [`docs/labs/data-byok.md`](labs/data-byok.md) · [`docs/diagrams/data_byok_architecture.svg`](diagrams/data_byok_architecture.svg) |
| **`lab.0trust.dev/grc-compliance`** | **Live (Lab 8 · 2-Seat Drift ↔ Auditor: Rohan Verma, Claire Dubois)** | `0trust-lab-grc-compliance/docs/ARCHITECTURE.md` |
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
