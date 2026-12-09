@AGENTS.md

## Claude Code Notes
- The architecture diagram sync skill is symlinked at `.claude/skills/architecture-diagram-sync/SKILL.md` (single source of truth in `.gemini/skills/architecture-diagram-sync/SKILL.md`).
- **Router & Live Deploy Safety:** `workers/lab-router` serves the workbenches on `lab.0trust.dev/*` and the legacy labs on `old-lab.0trust.dev/*` and auto-deploys on merge to `main`. When running from Claude Code, open a PR with green CI and pause for human review before merging changes that touch `workers/lab-router` or Terraform.
