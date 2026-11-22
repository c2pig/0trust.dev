# Agent & Contributor Instructions (`0trust.dev`)

## Mandatory Two-Way Architecture Diagram Sync

Whenever you modify code, UX flows, edge functions, or infrastructure under `src/`, `functions/`, `infra/`, `.github/workflows/`, **or any connected pillar repository** listed in [`docs/ECOSYSTEM_MAP.md`](docs/ECOSYSTEM_MAP.md):

1. Follow [`.gemini/skills/architecture-diagram-sync/SKILL.md`](.gemini/skills/architecture-diagram-sync/SKILL.md).
2. Update the corresponding **Global SVG diagrams** in [`docs/diagrams/`](docs/diagrams/) and [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) **in the same Pull Request**.
3. If the change affects a distributed pillar repo's public boundary, also update that repo's **Local** `docs/ARCHITECTURE.md`.

CI enforces local `0trust.dev` diagram updates via [`.github/workflows/diagram-check.yml`](.github/workflows/diagram-check.yml).

## Multi-Agent & Swarm Workflow (`/teamwork`)

When building features, labs, or multi-step changes (including via `/teamwork` or `swarm`), default to the 4-role least-privilege workflow in [`.agents/README.md`](.agents/README.md):

1. **`product-owner`** ([`.agents/roles/product-owner.md`](.agents/roles/product-owner.md)) → Sprint Spec.
2. **`security-architect`** ([`.agents/roles/security-architect.md`](.agents/roles/security-architect.md)) → Contract & Security Spec.
3. **`engineer`** ([`.agents/roles/engineer.md`](.agents/roles/engineer.md)) → Implementation, tests, and diagram sync (may run parallel `engineer` workers in `share` workspaces for independent labs/modules).
4. **`reviewer`** ([`.agents/roles/reviewer.md`](.agents/roles/reviewer.md)) → Audit against specs and `diagram-check.yml`.

## Always Create PR & Merge

- Never commit directly to `main` or leave completed work unmerged on a local branch.
- Always create a Pull Request from a feature branch and **merge it** once local verification and required CI checks pass.
