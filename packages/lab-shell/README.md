# `@0trust/lab-shell`

Canonical shared UX shell for `0trust.dev` and all Model 1 `c2pig/0trust-lab-*` repositories, enforcing the 4 Experience Invariants in [`docs/EXPERIENCE_BLUEPRINT.md`](../../docs/EXPERIENCE_BLUEPRINT.md):

1. **Capability-First Titles**
2. **4-Phase Cognitive Arc**
3. **Natural Document Flow**
4. **Sticky Bottom X-Ray Telemetry Drawer**

## Why Sync Script Instead of GitHub Packages (`$0/mo` Evaluation)

- GitHub Packages npm registry enforces `@<owner>/<pkg>` scoping (`@c2pig/lab-shell`, not `@0trust/lab-shell`) and requires `.npmrc` + `NODE_AUTH_TOKEN` even for CI/Cloudflare Pages builds.
- Instead, `0trust.dev/packages/lab-shell` + `scripts/sync-lab-shell.mjs` keeps the canonical shell files (`RoleSwitcherBar.tsx`, `XRayTelemetryDrawer.tsx`, `src/shell/index.ts`, `src/index.css`) locked across all 4 `0trust-lab-*` repos with **zero secrets**, **zero `.npmrc` friction**, and **`$0/mo`** Cloudflare Pages builds.

## Usage

```bash
# Check local sibling ../0trust-lab-* repos for shell drift
npm run check:shell-sync

# Check remote main branches on GitHub (used in CI)
node scripts/sync-lab-shell.mjs --check --remote

# Sync canonical shell files to local sibling ../0trust-lab-* repos
node scripts/sync-lab-shell.mjs --write
```
