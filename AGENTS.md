# Agent & Contributor Instructions (`0trust.dev`)

## Mandatory Two-Way Architecture Diagram Sync

Whenever you modify code, UX flows, edge functions, or infrastructure under `src/`, `functions/`, `infra/`, `.github/workflows/`, **or any connected pillar repository** listed in [`docs/ECOSYSTEM_MAP.md`](docs/ECOSYSTEM_MAP.md):

1. Follow [`.gemini/skills/architecture-diagram-sync/SKILL.md`](.gemini/skills/architecture-diagram-sync/SKILL.md).
2. Update the corresponding **Global SVG diagrams** in [`docs/diagrams/`](docs/diagrams/) and [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) **in the same Pull Request**.
3. If the change affects a distributed pillar repo's public boundary, also update that repo's **Local** `docs/ARCHITECTURE.md`.

CI enforces local `0trust.dev` diagram updates via [`.github/workflows/diagram-check.yml`](.github/workflows/diagram-check.yml).
