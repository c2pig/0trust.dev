---
name: architecture-diagram-sync
description: Automatically maintain the 3-Tier SVG Architecture Diagram Standard (JTBD + Platform Top-Down, Overall Platform Capability Zoom-In, and Single-Lab Zoom-In with repo metadata) in docs/diagrams/ and docs/ARCHITECTURE.md whenever code, UX flows, APIs, or Terraform infra change.
---

# Architecture Diagram Sync (3-Tier SVG Standard)

Whenever you modify application code, UX flows, API endpoints, contracts, or infrastructure (`src/`, `functions/`, `infra/`, `.github/workflows/`), you MUST keep the repository's architecture diagrams in sync **in the same commit or pull request**:

## 3-Tier Diagram Standard (`docs/diagrams/`)

1. **Tier 1 — JTBD + Platform Top-Down (`docs/diagrams/*_topdown.svg`)**:
   - Top = Experience Layer (Glass-Box Setup Wizard steps + token/artifact handoffs)
   - Middle = Platform Capability Layer (Cloudflare Pages Functions + IdP/Policy/AI adapters)
   - Bottom = Shared Observability Layer (`functions/api/_middleware.ts`, W3C `traceparent`, OTLP)
2. **Tier 2 — Overall Platform Capability Zoom-In (`docs/diagrams/platform_capability_zoomin.svg`)**:
   - 5-layer platform view showing how all current and future labs share Edge Security, Shared Middleware, Lab APIs, and State/Observability/IaC.
3. **Tier 3 — Single-Lab Zoom-In with Repo Metadata (`docs/diagrams/lab<N>_platform_capability_zoomin.svg`)**:
   - End-to-end internal wiring for a specific lab, with explicit `repo: <owner>/<repo> · <path>` metadata badges inside every component box.

## Checklist Before Opening a PR

- Update the affected SVG(s) in `docs/diagrams/` and link/update `docs/ARCHITECTURE.md` (and `docs/labs/<lab>.md` if applicable).
- Keep light-mode `#f8fafc` / `#ffffff` / `#0f172a` styling and ensure zero internal sprint/build-plan leaks on public UI diagrams.
- Include diagram updates in the same PR so `.github/workflows/diagram-check.yml` passes.
