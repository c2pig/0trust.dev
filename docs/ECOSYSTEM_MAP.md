# 0trust.dev Ecosystem Map (Two-Way Global ↔ Local Diagram Registry)

This file is the **single source of truth** linking `0trust.dev` (Master Hub, Router Worker & `@c2pig/*` Packages) to the **workbench repositories**, **`c2pig/0trust-lab-template`**, and **5 Upstream Reference Pillar Repositories**.

---

## 1. Workbench and Template Repositories

The nine standalone legacy lab repositories (`0trust-lab-*`, served on `old-lab.0trust.dev`) were archived and made private on 2026-12-24. Each workbench owns its UI, Cloud Run backend (`@c2pig/lab-runtime`), `infra/terraform/` (GCS remote state `gs://0trust-dev-tfstate`) and local `docs/ARCHITECTURE.md`.

| Repository | URL | State Prefixes |
| :--- | :--- | :--- |
| **`c2pig/0trust-agentic-ai-security`** (Workbench 1) | `https://lab.0trust.dev/agentic-ai` | `lab:agentic-ai:` |
| **`c2pig/0trust-workforce-identity`** (Workbench 2) | `https://lab.0trust.dev/workforce-identity` | `lab:workforce-identity:` |
| **`c2pig/0trust-devsecops-supply-chain`** (Workbench 3) | `https://lab.0trust.dev/devsecops-supply-chain` | `lab:devsecops:` |
| **`c2pig/0trust-sase-data-secops`** (Workbench 4) | `https://lab.0trust.dev/sase-data-secops` | `lab:sase-data-secops:` |
| **`c2pig/0trust-agent-federated-identity`** (Workbench 5) | `https://lab.0trust.dev/agent-federated-identity` | `lab:agent-federated-identity:` |
| **`c2pig/0trust-ai-secops`** (Workbench 6) | `https://lab.0trust.dev/ai-secops` | `lab:ai-secops:` |
| **`c2pig/0trust-lab-template`** (template) | `is_template: true` | `lab-template:state:` |

---

## 2. Master Hub, Common Platform & Upstream Reference Repositories

| Repository | Role | Labs Powered | Global Diagrams to Sync (`0trust.dev`) | Local Architecture Target |
| :--- | :--- | :--- | :--- | :--- |
| **`c2pig/0trust.dev`** *(Master Hub)* | Portfolio Hub (`HomePage.tsx` + `WorkbenchHubPage.tsx`), Router Worker (`workers/lab-router/` · `0trust-lab-router`), `@c2pig/lab-{contracts,shell,runtime}`, Reusable Workflows | **All workbenches** | `docs/diagrams/platform_capability_zoomin.svg`<br/>`docs/ARCHITECTURE.md` | [`docs/ARCHITECTURE.md`](ARCHITECTURE.md) |
| **`c2pig/managed-infrastructure`** | Common Platform IaC (GCP Foundation + Firestore + WIF OIDC, `edge-access` CF Access, `0trust-jit-access-cleanup`, `modules/{cloudflare-pages-lab,cloud-run-lab,entra-external-ciam,aws-gcp-oidc-trust}`) | **All workbenches** | `docs/diagrams/platform_capability_zoomin.svg` | `managed-infrastructure/docs/ARCHITECTURE.md` |

---

## 3. Two-Way Sync Protocol

1. **Local → Global**: when a workbench changes a public boundary (`lab.manifest.json`, API routes, state prefixes or Terraform outputs), it also updates `0trust.dev/docs/diagrams/platform_capability_zoomin.svg`. Internal changes update only its local `docs/ARCHITECTURE.md`.
2. **Global → Local**: `0trust.dev` publishes `@c2pig/lab-contracts`, `@c2pig/lab-shell` and `@c2pig/lab-runtime` to GitHub Packages (`.github/workflows/publish-packages.yml`, `pkg-v*` tags) alongside reusable workflows (`reusable-lab-{ci,deploy,diagram-check,tf}.yml`).
