# Agent & Contributor Instructions (`0trust.dev`)

## Mandatory 3-Tier Architecture Diagram Sync

Whenever you modify code, UX flows, edge functions, or infrastructure under:
- `src/`
- `functions/`
- `infra/`
- `.github/workflows/`

You **must** follow [`.gemini/skills/architecture-diagram-sync/SKILL.md`](.gemini/skills/architecture-diagram-sync/SKILL.md) and update the corresponding SVG diagrams in [`docs/diagrams/`](docs/diagrams/) and [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) (or [`docs/labs/`](docs/labs/agentic-transaction.md)) **in the same Pull Request**.

CI enforces this via [`.github/workflows/diagram-check.yml`](.github/workflows/diagram-check.yml).
