# Agent & Contributor Instructions (`0trust.dev`)

## Scoped Two-Way Architecture Diagram Sync

Only sync architecture diagrams when changes affect **architecture, routes, public contracts, KV prefixes, or infra/trust boundaries** under `src/`, `functions/`, `infra/`, `.github/workflows/`, or connected pillar repos ([`docs/ECOSYSTEM_MAP.md`](docs/ECOSYSTEM_MAP.md)):

1. Follow [`.gemini/skills/architecture-diagram-sync/SKILL.md`](.gemini/skills/architecture-diagram-sync/SKILL.md).
2. Update the corresponding **Global SVG diagrams** in [`docs/diagrams/`](docs/diagrams/) and [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) **in the same Pull Request** (use `rg` + targeted `replace_file_content` on affected SVG nodes rather than reading/rewriting full SVGs).
3. If a distributed pillar repo's public boundary changes, also update its **Local** `docs/ARCHITECTURE.md`.
4. For UI styling, copy fixes, bug fixes, or internal refactors, skip diagram edits and add the `skip-diagram-check` label to the PR ([`.github/workflows/diagram-check.yml`](.github/workflows/diagram-check.yml)).

## Default Build & Multi-Agent Workflow (`/teamwork`)

Default to **single-agent direct execution** for features, fixes, and multi-step changes (implement, verify, sync diagrams if needed, and create/merge a PR directly in one context).

Only activate the 4-role least-privilege workflow in [`.agents/README.md`](.agents/README.md) when **explicitly requested** (e.g., via `/teamwork` or `swarm`):

1. **`product-owner`** ([`.agents/roles/product-owner.md`](.agents/roles/product-owner.md)) → Sprint Spec.
2. **`security-architect`** ([`.agents/roles/security-architect.md`](.agents/roles/security-architect.md)) → Contract & Security Spec.
3. **`engineer`** ([`.agents/roles/engineer.md`](.agents/roles/engineer.md)) → Implementation, tests, and diagram sync (may run parallel `engineer` workers in `share` workspaces for independent labs/modules).
4. **`reviewer`** ([`.agents/roles/reviewer.md`](.agents/roles/reviewer.md)) → Audit against specs and `diagram-check.yml`.

## Always Create PR & Merge

- Never commit directly to `main` or leave completed work unmerged on a local branch.
- Always create a Pull Request from a feature branch and **merge it** once local verification and required CI checks pass.
