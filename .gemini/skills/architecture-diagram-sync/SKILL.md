---
name: architecture-diagram-sync
description: Two-way Global (0trust.dev) and Local (pillar repos) architecture diagram sync following the 3-Tier SVG Standard whenever code, UX flows, APIs, or Terraform infra change.
---

# Architecture Diagram Sync (Two-Way Global ↔ Local Standard)

Whenever you modify application code, UX flows, API endpoints, contracts, or infrastructure in **either** `0trust.dev` (master repo) **or** any connected pillar repo listed in [`docs/ECOSYSTEM_MAP.md`](../../../docs/ECOSYSTEM_MAP.md), you MUST keep **both** Global and Local diagrams in sync:

## Two-Way Sync Rules

1. **When a Pillar Repo Changes (Local → Global)**:
   - **Local Sync**: Update `<pillar-repo>/docs/ARCHITECTURE.md` (or `<pillar-repo>/docs/diagrams/`) in the same PR.
   - **Global Sync**: Check `0trust.dev/docs/ECOSYSTEM_MAP.md`. If a public contract, API boundary, capability, or Terraform stack output changed, also update the corresponding **Tier 2 / Tier 3 SVG** in `0trust.dev/docs/diagrams/` via a PR on `0trust.dev`.
2. **When `0trust.dev` Changes (Global → Local)**:
   - Update the affected SVG(s) in `0trust.dev/docs/diagrams/` and `0trust.dev/docs/ARCHITECTURE.md` in the same PR.
   - If a lab introduces a new backend contract or requirement for a pillar repo, flag or update that pillar repo's `docs/ARCHITECTURE.md`.

## 3-Tier SVG Diagram Standard (`0trust.dev/docs/diagrams/`)

1. **Tier 1 — JTBD + Platform Top-Down (`*_topdown.svg`)**: Experience (Top) → Platform (Middle) → Shared Observability (Bottom).
2. **Tier 2 — Overall Platform Capability Zoom-In (`platform_capability_zoomin.svg`)**: 5-layer platform view across all labs.
3. **Tier 3 — Single-Lab Zoom-In with Repo Metadata (`lab<N>_platform_capability_zoomin.svg`)**: Lab-specific internal wiring with `repo: <owner>/<repo> · <path>` badges in every box.
