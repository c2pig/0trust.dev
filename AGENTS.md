# Agent & Contributor Instructions (`0trust.dev`)

## Mandatory 3-Tier Architecture Diagram Sync

Whenever you modify code, UX flows, edge functions, or infrastructure under:
- `src/`
- `functions/`
- `infra/`
- `.github/workflows/`

You **must** follow [`.gemini/skills/architecture-diagram-sync/SKILL.md`](.gemini/skills/architecture-diagram-sync/SKILL.md) and update the corresponding SVG diagrams in [`docs/diagrams/`](docs/diagrams/) and [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) (or [`docs/labs/`](docs/labs/agentic-transaction.md)) **in the same Pull Request**.

CI enforces this via [`.github/workflows/diagram-check.yml`](.github/workflows/diagram-check.yml).

---

## Multi-Agent Build Workflow

This repository uses a **4-agent least-privilege build workflow** codified in [`.agents/README.md`](.agents/README.md):

1. **Product & Experience Owner** ([`.agents/roles/product-owner.md`](.agents/roles/product-owner.md)) — *Read-only*; produces scoped Sprint Specs and acceptance criteria.
2. **Security & Ecosystem Architect** ([`.agents/roles/security-architect.md`](.agents/roles/security-architect.md)) — *Read-only (multi-repo)*; aligns contracts with sibling repos and defines security invariants.
3. **Full-Stack Builder** ([`.agents/roles/engineer.md`](.agents/roles/engineer.md)) — *Read + Write + Shell*; implements code, updates diagrams, and verifies `npm run typecheck && npm run build`.
4. **Reviewer & Compliance Gatekeeper** ([`.agents/roles/reviewer.md`](.agents/roles/reviewer.md)) — *Read-only*; audits diffs against specs, security invariants, and `diagram-check.yml` (`APPROVE` / `CHANGES_REQUESTED`).

