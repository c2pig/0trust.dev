# `0trust.dev` New-Joiner Developer Onboarding Guide

> **Goal:** Get a fresh machine or VM cloned, authenticated to `@c2pig/*` GitHub Packages, and running the hub and a workbench in **under 15 minutes**.

---

## 1. Prerequisites

- **Node.js 22** (`node -v`) & **npm 10+**
- **Git** + **GitHub CLI (`gh`)** (`gh auth status`)
- Optional for IaC/containers: **Terraform 1.11.4+**, **Docker** (with BuildKit enabled)

---

## 2. Configure GitHub Packages (`~/.npmrc`)

The workbench repos and `0trust-lab-template` consume three versioned packages published by `c2pig/0trust.dev`:
- `@c2pig/lab-contracts`
- `@c2pig/lab-shell`
- `@c2pig/lab-runtime`

Each repo ships a project `.npmrc` referencing `${NODE_AUTH_TOKEN}`:
```ini
@c2pig:registry=https://npm.pkg.github.com
//npm.pkg.github.com/:_authToken=${NODE_AUTH_TOKEN}
```

For local development without exporting `NODE_AUTH_TOKEN` in every shell:
1. Create a GitHub Personal Access Token (classic or fine-grained) with `read:packages` scope.
2. Save it in `~/.npmrc` (never commit tokens into any repository):
   ```bash
   umask 077
   cat <<'EOF' > ~/.npmrc
   @c2pig:registry=https://npm.pkg.github.com
   //npm.pkg.github.com/:_authToken=<YOUR_READ_PACKAGES_PAT>
   EOF
   ```
3. Verify with `npm view @c2pig/lab-shell version` (never prints the token).

---

## 3. Run the Hub and a Workbench

Clone `c2pig/0trust.dev` and the workbench you are changing side by side (the list is in [`docs/ECOSYSTEM_MAP.md`](docs/ECOSYSTEM_MAP.md)), then run `npm ci && npm run dev` in each. Each workbench repo documents its own ports and API server.

> **Routing:** `0trust-lab-router` serves only `/<id>`, `/api/<id>/*`, `/<id>/api/*` and `/api/auth/me` (with `X-Verified-User-*` upstream headers).

---

## 4. Developing Shared `@c2pig/*` Packages (`npm link`)

When editing `packages/lab-contracts`, `packages/lab-shell`, or `packages/lab-runtime`:

```bash
# In 0trust.dev: build all 3 packages
npm run build:packages

# Link into a workbench repo (creates node_modules/@c2pig/* symlinks)
npm --prefix ../0trust-sase-data-secops link ../0trust.dev/packages/lab-{contracts,shell,runtime}

# Run package tests in 0trust.dev and workbench tests in the target repo
npm run test:packages
npm --prefix ../0trust-sase-data-secops test
```

When releasing a new package version:
1. Bump `"version"` across `packages/*/package.json` and run `npm install --package-lock-only`.
2. Merge via PR to `main`, then tag `pkg-vX.Y.Z` and push the tag to trigger `.github/workflows/publish-packages.yml`.

---

## 5. Creating a New Workbench

Start from [`c2pig/0trust-lab-template`](https://github.com/c2pig/0trust-lab-template) (`Use this template`), then follow 5b.

### 5b. Adding a `lab.0trust.dev` Workbench

Each list below has one source of truth, so a workbench needs one entry in each:

```
managed-infrastructure  stacks/envs/prod/workbenches.json ─► foundation (WIF, deployer SA) + edge-access (Access, Pages gating)
0trust.dev              src/contracts/workbenchCatalog.ts ─► hub cards, router routes (/<id>, /api/<id>), Pages origin
                        workers/lab-router/wrangler.toml  ─► CLOUD_RUN_ORIGIN_<ID> (empty until the first Cloud Run deploy)
lab repo                ci.yml / deploy.yml / diagram-check.yml = thin callers of the hub's reusable-lab-*.yml
```

1. Infra: add the entry to `workbenches.json`, merge, apply foundation and edge-access.
2. Lab repo: copy the three workflow callers from an existing workbench, set repo secrets, apply `infra/terraform`, merge to deploy.
3. Hub: add the catalog entry (with `status: 'coming-next'` until verified) and an empty `CLOUD_RUN_ORIGIN_<ID>`; the router derives `/api/<id>` and `https://<repo>.pages.dev` from the entry. Set the origin after the first Cloud Run deploy, then flip the status to `live`.
4. **Adding a Cloud Run service to an existing workbench**: apply `infra/terraform` **before** merging a pipeline (`deploy.yml`) change that adds the service, or the CI deploy fails with `PERMISSION_DENIED` (`run.services.get`) because the service and its `roles/run.developer` binding do not exist yet.

---

## 6. PR, CI & Architecture Diagram Sync Rules

- **Never commit directly to `main`**: always create a feature branch, run local `typecheck`, `test`, and `build`, open a PR, verify CI passes, and merge.
- **Scoped Two-Way Diagram Sync**: If your PR alters routes, public contracts, KV prefixes, seats, or Terraform/trust boundaries under `src/`, `functions/`, `workers/`, `infra/`, or `.github/workflows/`, update `docs/ARCHITECTURE.md` and affected SVGs in `docs/diagrams/` in the **same PR** (see `AGENTS.md` and `.gemini/skills/architecture-diagram-sync/SKILL.md`).
- **UI/Copy-Only Edits**: Add the `skip-diagram-check` PR label to bypass `diagram-check.yml`.
- **Shared lab workflows**: lab `ci.yml`, `deploy.yml` and `diagram-check.yml` are thin callers of `reusable-lab-ci.yml`, `reusable-lab-deploy.yml` and `reusable-lab-diagram-check.yml`, pinned by commit SHA. After changing a reusable workflow, re-pin the labs with `node scripts/bump-lab-workflow-pins.mjs $(git rev-parse origin/main) ../0trust-*` (it fails on a caller that names a workflow missing at that SHA) and open a PR per lab. Labs with Rego policies set `opa_version` on `reusable-lab-ci.yml` to run `opa test` before the prebuild hook.

---

## 7. Further Reading

- [Ecosystem Map (`docs/ECOSYSTEM_MAP.md`)](docs/ECOSYSTEM_MAP.md)
- [Global Architecture (`docs/ARCHITECTURE.md`)](docs/ARCHITECTURE.md)
- [Experience Blueprint (`docs/EXPERIENCE_BLUEPRINT.md`)](docs/EXPERIENCE_BLUEPRINT.md)
