# 0trust.dev Ecosystem Map (Two-Way Global ↔ Local Diagram Registry)

This file is the **single source of truth** linking `0trust.dev` (Master Hub, Router Worker & `@c2pig/*` Packages) to all **9 Model 1 Standalone Lab Repositories**, **`c2pig/0trust-lab-template`**, and **5 Upstream Reference Pillar Repositories**.

---

## 1. Model 1 Standalone Lab Repositories (`0trust-lab-*`)

Each Model 1 lab repository owns its full vertical slice: Seat UI (`@c2pig/lab-shell`), browser fallback engine, Cloud Run Hono backend (`@c2pig/lab-runtime` over `/api/<slug>/*`), lab-scoped `infra/terraform/` (consuming `managed-infrastructure` modules & GCS remote state `gs://0trust-dev-tfstate`), `lab.manifest.json` (`@c2pig/lab-contracts`), and local `docs/ARCHITECTURE.md`.

| Repository | Standalone URL | Archetype | State Prefixes | Deep-Dive Spec & Local Architecture |
| :--- | :--- | :---: | :--- | :--- |
| **`c2pig/0trust-lab-workforce-journey`** | `https://lab.0trust.dev/workforce-journey` | **A** (3-Seat) | `lab1:dir:`, `lab1:jit-req:`, `lab1:pam:`, `lab1:revoked:` | [`docs/labs/workforce-journey.md`](labs/workforce-journey.md) · `0trust-lab-workforce-journey/docs/ARCHITECTURE.md` |
| **`c2pig/0trust-lab-agentic-transaction`** | `https://lab.0trust.dev/agentic-transaction` | **A + C** (3-Seat + POE) | `lab2:agentic:`, `lab2:cap:`, `playground:v1:` | [`docs/labs/agentic-transaction.md`](labs/agentic-transaction.md) · `0trust-lab-agentic-transaction/docs/ARCHITECTURE.md` |
| **`c2pig/0trust-lab-secops-resilience`** | `https://lab.0trust.dev/secops-resilience` | **B + C** (3-Seat War Room + POE) | `lab3:secops:` | [`docs/labs/secops-resilience.md`](labs/secops-resilience.md) · `0trust-lab-secops-resilience/docs/ARCHITECTURE.md` |
| **`c2pig/0trust-lab-devsecops-gatekeeper`** | `https://lab.0trust.dev/devsecops-gatekeeper` | **C** (2-Seat POE + Patch) | `lab4:devsecops:` | [`docs/labs/devsecops-gatekeeper.md`](labs/devsecops-gatekeeper.md) · `0trust-lab-devsecops-gatekeeper/docs/ARCHITECTURE.md` |
| **`c2pig/0trust-lab-sase-tunnel`** | `https://lab.0trust.dev/sase-tunnel` | **C** (2-Seat POE + Patch) | `lab5:sase:` | [`docs/labs/sase-tunnel.md`](labs/sase-tunnel.md) · `0trust-lab-sase-tunnel/docs/ARCHITECTURE.md` |
| **`c2pig/0trust-lab-secops-soar`** | `https://lab.0trust.dev/secops-soar` | **B** (2-Seat War Room) | `lab6:soar:` | [`docs/labs/secops-soar.md`](labs/secops-soar.md) · `0trust-lab-secops-soar/docs/ARCHITECTURE.md` |
| **`c2pig/0trust-lab-data-byok`** | `https://lab.0trust.dev/data-byok` | **A** (3-Seat) | `lab7:byok:` | [`docs/labs/data-byok.md`](labs/data-byok.md) · `0trust-lab-data-byok/docs/ARCHITECTURE.md` |
| **`c2pig/0trust-lab-grc-compliance`** | `https://lab.0trust.dev/grc-compliance` | **D** (2-Seat Drift ↔ Auditor) | `lab8:grc:` | [`docs/labs/grc-compliance.md`](labs/grc-compliance.md) · `0trust-lab-grc-compliance/docs/ARCHITECTURE.md` |
| **`c2pig/0trust-lab-resilience-tabletop`** | `https://lab.0trust.dev/resilience-tabletop` | **B** (2-Seat War Room) | `lab9:resilience:` | [`docs/labs/resilience-tabletop.md`](labs/resilience-tabletop.md) · `0trust-lab-resilience-tabletop/docs/ARCHITECTURE.md` |
| **`c2pig/0trust-lab-template`** *(Template)* | `is_template: true` | **Starter** (2-Seat) | `lab-template:state:` | [`ONBOARDING.md`](../ONBOARDING.md) · `0trust-lab-template/docs/ARCHITECTURE.md` |

---

## 2. Master Hub, Common Platform & Upstream Reference Repositories

| Repository | Role | Labs Powered | Global Diagrams to Sync (`0trust.dev`) | Local Architecture Target |
| :--- | :--- | :--- | :--- | :--- |
| **`c2pig/0trust.dev`** *(Master Hub)* | Portfolio Hub (`HomePage.tsx` + `LabDirectoryPage.tsx`), Router Worker (`workers/lab-router/` · `0trust-lab-router`), `@c2pig/lab-{contracts,shell,runtime}`, Reusable Workflows, `scripts/dev-workspace.mjs` | **All Labs** | `docs/diagrams/platform_capability_zoomin.svg`<br/>`docs/ARCHITECTURE.md` | [`docs/ARCHITECTURE.md`](ARCHITECTURE.md) |
| **`c2pig/managed-infrastructure`** | Common Platform IaC (GCP Foundation + Firestore + WIF OIDC, `edge-access` CF Access, `0trust-jit-access-cleanup`, `modules/{cloudflare-pages-lab,cloud-run-lab,entra-external-ciam,aws-gcp-oidc-trust}`) | **All Labs** | `docs/diagrams/platform_capability_zoomin.svg` | `managed-infrastructure/docs/ARCHITECTURE.md` |
| **`c2pig/iam-demo`** *(Upstream Reference)* | Upstream Workforce IAM & PAM Reference (SCIM 2.0, JML, SoD, 15m JIT PIM) | `0trust-lab-workforce-journey` | `docs/diagrams/workforce_journey_blueprint_topdown.svg`<br/>`docs/diagrams/workforce_journey_platform_capability_zoomin.svg` | `iam-demo/docs/ARCHITECTURE.md` |
| **`c2pig/cross-cloud-agent-identity`** *(Upstream Reference)* | Upstream Delegated Agent Identity Reference (Auth0 strip, Okta ID-JAG `900s`, GCP↔AWS OBO) | `0trust-lab-agentic-transaction` | `docs/diagrams/platform_capability_zoomin.svg` | `cross-cloud-agent-identity/docs/ARCHITECTURE.md` |
| **`c2pig/agent-governance`** *(Upstream Reference)* | Upstream MCP Policy Proxy & DLP Rules (`DLP-001..004`, RBAC, HITL, Kill Switch) | `0trust-lab-agentic-transaction`, `0trust-lab-secops-resilience`, `0trust-lab-data-byok` | `docs/diagrams/platform_capability_zoomin.svg` | `agent-governance/docs/ARCHITECTURE.md` |
| **`c2pig/now-erp-overlay-app`** *(Upstream Reference)* | Upstream ServiceNow Fluent ERP Overlay (Bedrock SigV4 Advisory + HITL Gate) | `0trust-lab-agentic-transaction` | `docs/diagrams/platform_capability_zoomin.svg` | `now-erp-overlay-app/docs/ARCHITECTURE.md` |
| **`c2pig/0trust-lab3-agent-sample`** *(Sample Fixture)* | Read-only sample enterprise AI agent repo with live PR #1 (drifted) & PR #2 (attested) | `0trust-lab-secops-resilience` | `docs/labs/secops-resilience.md` | `0trust-lab3-agent-sample/README.md` |

---

## 3. Two-Way Sync Protocol

1. **Local → Global (Automated `repository_dispatch`)**: Each `0trust-lab-*` repo runs `.github/workflows/sync-to-hub.yml` on `main` pushes touching `lab.manifest.json` or `docs/diagrams/*.svg`, firing `repository_dispatch` (`event_type: lab_contract_updated`) to `c2pig/0trust.dev`. The hub's `.github/workflows/sync-from-lab.yml` runs `scripts/validate-lab-manifests.mjs` to verify contract alignment with `src/contracts/labManifest.ts`. When a lab changes internal UI/helpers, it updates only its local `docs/ARCHITECTURE.md` and `docs/diagrams/*.svg`. When it changes a public boundary (`lab.manifest.json`, API routes, state prefixes, or Terraform outputs), it also updates `0trust.dev/docs/diagrams/platform_capability_zoomin.svg` and `0trust.dev/src/contracts/labManifest.ts`.
2. **Global → Local (`@c2pig/*` GitHub Packages + Reusable Workflows)**: `0trust.dev` publishes `@c2pig/lab-contracts`, `@c2pig/lab-shell`, and `@c2pig/lab-runtime` to GitHub Packages (`https://npm.pkg.github.com`) via `.github/workflows/publish-packages.yml` (`pkg-v*` tags) alongside reusable workflows (`reusable-lab-{ci,deploy,diagram-check,tf}.yml@main`). All 9 `0trust-lab-*` repos and `0trust-lab-template` consume `@c2pig/*` directly via npm (`Renovate` proposes upgrades) and link locally via `node scripts/dev-workspace.mjs --link-packages`.
