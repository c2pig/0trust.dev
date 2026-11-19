# Agent & Contributor Instructions (`0trust.dev`)

## Mandatory Architecture Diagram Sync

Whenever you modify code, UX flows, edge functions, or infrastructure under:
- `src/`
- `functions/`
- `infra/`
- `.github/workflows/`

You **must** inspect and update the corresponding Mermaid diagrams in [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) or [`docs/labs/`](docs/labs/agentic-transaction.md) (and [`README.md`](README.md) if ecosystem boundaries change) **in the same Pull Request**.

CI enforces this via [`.github/workflows/diagram-check.yml`](.github/workflows/diagram-check.yml).
