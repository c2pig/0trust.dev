# 0trust.dev Ecosystem Map (Two-Way Global ↔ Local Diagram Registry)

This file is the **single source of truth** linking `0trust.dev` (Global Master Hub & Shared Shell) to all **9 Model 1 Standalone Lab Repositories** and **5 Upstream Pillar Repositories**.

---

## 1. Model 1 Standalone Lab Repositories (`0trust-lab-*`)

Each Model 1 lab repository owns its full vertical slice: Seat UI, browser fallback engine, Edge Pages Functions (`/api/<slug>/*`), lab-scoped `infra/terraform/` (consuming `managed-infrastructure` modules & shared `STATE_KV`), `lab.manifest.json`, and local `docs/ARCHITECTURE.md`.

| Repository | Standalone URL | Archetype | `STATE_KV` Prefixes | Local Architecture Target |
| :--- | :--- | :---: | :--- | :--- |
| **`c2pig/0trust-lab-workforce-journey`** | `https://lab.0trust.dev/workforce-journey` | **A** (3-Seat) | `lab1:dir:`, `lab1:jit-req:`, `lab1:revoked:` | `0trust-lab-workforce-journey/docs/ARCHITECTURE.md` |
| **`c2pig/0trust-lab-agentic-transaction`** | `https://lab.0trust.dev/agentic-transaction` | **A + C** (3-Seat + POE) | `lab2:agentic:`, `lab2:cap:`, `playground:v1:` | `0trust-lab-agentic-transaction/docs/ARCHITECTURE.md` |
| **`c2pig/0trust-lab-secops-resilience`** | `https://lab.0trust.dev/secops-resilience` | **B + C** (3-Seat War Room + POE) | `lab3:secops:` | `0trust-lab-secops-resilience/docs/ARCHITECTURE.md` |
| **`c2pig/0trust-lab-devsecops-gatekeeper`** | `https://lab.0trust.dev/devsecops-gatekeeper` | **C** (2-Seat POE + Patch) | `lab4:devsecops:` | `0trust-lab-devsecops-gatekeeper/docs/ARCHITECTURE.md` |
| **`c2pig/0trust-lab-sase-tunnel`** | `https://lab.0trust.dev/sase-tunnel` | **C** (2-Seat POE + Patch) | `lab5:sase:` | `0trust-lab-sase-tunnel/docs/ARCHITECTURE.md` |
| **`c2pig/0trust-lab-secops-soar`** | `https://lab.0trust.dev/secops-soar` | **B** (2-Seat War Room) | `lab6:soar:` | `0trust-lab-secops-soar/docs/ARCHITECTURE.md` |
| **`c2pig/0trust-lab-data-byok`** | `https://lab.0trust.dev/data-byok` | **A** (3-Seat) | `lab7:byok:` | `0trust-lab-data-byok/docs/ARCHITECTURE.md` |
| **`c2pig/0trust-lab-grc-compliance`** | `https://lab.0trust.dev/grc-compliance` | **D** (2-Seat Drift ↔ Auditor) | `lab8:grc:` | `0trust-lab-grc-compliance/docs/ARCHITECTURE.md` |
| **`c2pig/0trust-lab-resilience-tabletop`** | `https://lab.0trust.dev/resilience-tabletop` | **B** (2-Seat War Room) | `lab9:resilience:` | `0trust-lab-resilience-tabletop/docs/ARCHITECTURE.md` |

---

## 2. Master Hub, Common Platform & Upstream Pillar Repositories

| Repository | Local Role | Labs Powered | Global Diagrams to Sync (`0trust.dev`) | Local Architecture Target |
| :--- | :--- | :--- | :--- | :--- |
| **`c2pig/0trust.dev`** *(Master Hub)* | Portfolio Hub (`HomePage.tsx`), Router Worker (`workers/lab-router/` · `0trust-lab-router`), Shared Shell (`packages/lab-shell/` + `src/shell/`), `labManifest.ts`, `_middleware.ts`, Weekly Reset (`/api/admin/reset`), Cross-Repo Sync (`sync-from-lab.yml`) | **All Labs** | `docs/diagrams/platform_capability_zoomin.svg`<br/>`docs/ARCHITECTURE.md` | [`docs/ARCHITECTURE.md`](ARCHITECTURE.md) |
| **`c2pig/managed-infrastructure`** | Common Platform IaC (`STATE_KV`, Zones, `modules/cloudflare-pages-lab`, `modules/entra-external-ciam`, `aws-gcp-oidc-trust`) | **All Labs** | `docs/diagrams/platform_capability_zoomin.svg` | `managed-infrastructure/docs/ARCHITECTURE.md` |
| **`c2pig/iam-demo`** | Upstream Workforce IAM & PAM API (SCIM 2.0, JML, SoD, 15m JIT PIM) | `0trust-lab-workforce-journey` | `docs/diagrams/workforce_journey_blueprint_topdown.svg`<br/>`docs/diagrams/workforce_journey_platform_capability_zoomin.svg` | `iam-demo/docs/ARCHITECTURE.md` |
| **`c2pig/cross-cloud-agent-identity`** | Upstream Delegated Agent Identity (Auth0 strip, Okta ID-JAG `900s`, GCP↔AWS OBO) | `0trust-lab-agentic-transaction` | `docs/diagrams/platform_capability_zoomin.svg` | `cross-cloud-agent-identity/docs/ARCHITECTURE.md` |
| **`c2pig/agent-governance`** | Upstream MCP Policy Proxy & DLP Rules (`DLP-001..004`, RBAC, HITL, Kill Switch) | `0trust-lab-agentic-transaction`, `0trust-lab-data-byok` | `docs/diagrams/platform_capability_zoomin.svg` | `agent-governance/docs/ARCHITECTURE.md` |
| **`c2pig/now-erp-overlay-app`** | Upstream ServiceNow Fluent ERP Overlay (Bedrock SigV4 Advisory + HITL Gate) | `0trust-lab-agentic-transaction` | `docs/diagrams/platform_capability_zoomin.svg` | `now-erp-overlay-app/docs/ARCHITECTURE.md` |

---

## 3. Two-Way Sync Protocol

1. **Local → Global (Automated `repository_dispatch`)**: Each `0trust-lab-*` repo runs `.github/workflows/sync-to-hub.yml` on `main` pushes touching `lab.manifest.json` or `docs/diagrams/*.svg`, firing `repository_dispatch` (`event_type: lab_contract_updated`) to `c2pig/0trust.dev`. The hub's `.github/workflows/sync-from-lab.yml` runs `scripts/validate-lab-manifests.mjs` and `scripts/sync-lab-shell.mjs --check --remote` to verify contract alignment with `src/contracts/labManifest.ts`. When a lab changes an internal UI/helper, it updates only its local `docs/ARCHITECTURE.md` and `docs/diagrams/*.svg`. When it changes a public boundary (`lab.manifest.json`, Edge API routes, KV prefixes, or Terraform outputs), it also updates `0trust.dev/docs/diagrams/platform_capability_zoomin.svg` and `0trust.dev/src/contracts/labManifest.ts`.
2. **Global → Local (`@0trust/lab-shell`)**: `0trust.dev/packages/lab-shell/` is the canonical `$0/mo` shell package (`RoleSwitcherBar.tsx`, `XRayTelemetryDrawer.tsx`, `index.css` shell tokens, `src/shell/index.ts`), synced and drift-checked across all 9 `0trust-lab-*` repos via `scripts/sync-lab-shell.mjs` (avoiding GitHub Packages `.npmrc` token friction in Cloudflare Pages). When `0trust.dev` or `managed-infrastructure` updates the shared Lab Shell, `_middleware.ts`, or common Terraform modules (`STATE_KV`, `modules/cloudflare-pages-lab`), affected `0trust-lab-*` repos sync the update and update their local `docs/ARCHITECTURE.md`.
