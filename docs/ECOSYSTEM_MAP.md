# 0trust.dev Ecosystem Map (Two-Way Global ↔ Local Diagram Registry)

This file is the **single source of truth** linking `0trust.dev` (Global Portfolio & Labs) to all **5 distributed pillar repositories** (Local Architectures).

---

## 1. Repository Ownership & Diagram Sync Matrix

| Repository | Local Role | Labs Powered on `0trust.dev` | Global Diagrams to Sync (`0trust.dev`) | Local Architecture Target |
| :--- | :--- | :--- | :--- | :--- |
| **`c2pig/0trust.dev`** *(Master Hub)* | Portfolio Hub, Setup-Wizard UI, Cloudflare Edge APIs, `_middleware.ts` | **All Labs (1–3)** | `docs/diagrams/platform_capability_zoomin.svg`<br/>`docs/diagrams/lab*_topdown.svg` | [`docs/ARCHITECTURE.md`](ARCHITECTURE.md) |
| **`c2pig/iam-demo`** | Workforce IAM (SCIM 2.0, JML, SoD, 15m JIT PIM) | **Lab 1** (`Workforce Identity Lifecycle`) | `docs/diagrams/workforce_journey_blueprint_topdown.svg`<br/>`docs/diagrams/workforce_journey_platform_capability_zoomin.svg` | `iam-demo/docs/ARCHITECTURE.md` |
| **`c2pig/cross-cloud-agent-identity`** | Delegated Agent Identity (Auth0 strip, Okta ID-JAG, GCP↔AWS OBO) | **Lab 2** (`AI Agent ERP Overlay`) | `docs/diagrams/platform_capability_zoomin.svg`<br/>`docs/labs/agentic-transaction.md` | `cross-cloud-agent-identity/docs/ARCHITECTURE.md` |
| **`c2pig/agent-governance`** | MCP Policy Proxy (RBAC, DLP, Prompt-Injection Canary, Kill Switch) | **Lab 2** & **Lab 3** | `docs/diagrams/platform_capability_zoomin.svg`<br/>`docs/labs/agentic-transaction.md` | `agent-governance/docs/ARCHITECTURE.md` |
| **`c2pig/now-erp-overlay-app`** | ServiceNow Fluent ERP Overlay (Bedrock SigV4 Advisory + HITL Gate) | **Lab 2** (`AI Agent ERP Overlay`) | `docs/labs/agentic-transaction.md`<br/>`docs/diagrams/platform_capability_zoomin.svg` | `now-erp-overlay-app/docs/ARCHITECTURE.md` |
| **`c2pig/managed-infrastructure`** | Multi-Cloud Terraform IaC (`cross-cloud-trust`, `agent-runtime`, `iam-zero-trust`) | **All Labs (1–3)** | `docs/diagrams/platform_capability_zoomin.svg`<br/>`docs/diagrams/lab*_platform_capability_zoomin.svg` | `managed-infrastructure/docs/ARCHITECTURE.md` |

---

## 2. Two-Way Sync Protocol

1. **Local → Global**: When a pillar repo changes a public contract, API, role model, or Terraform output, update `<pillar-repo>/docs/ARCHITECTURE.md` **and** update the matching Global SVG(s) in `0trust.dev/docs/diagrams/`.
2. **Global → Local**: When `0trust.dev` introduces a new lab capability or backend contract, update `0trust.dev/docs/diagrams/` **and** update the affected pillar repo's `docs/ARCHITECTURE.md`.
