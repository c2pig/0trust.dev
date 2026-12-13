# `0trust.dev` New-Joiner Developer Onboarding Guide

> **Goal:** Get a fresh machine or VM cloned, authenticated to `@c2pig/*` GitHub Packages, linked for live cross-repo development, and running the hub + standalone labs on non-colliding ports in **under 15 minutes**.

---

## 1. Prerequisites

- **Node.js 22** (`node -v`) & **npm 10+**
- **Git** + **GitHub CLI (`gh`)** (`gh auth status`)
- Optional for IaC/containers: **Terraform 1.11.4+**, **Docker** (with BuildKit enabled)

---

## 2. Configure GitHub Packages (`~/.npmrc`)

All 9 standalone labs and `0trust-lab-template` consume three versioned packages published by `c2pig/0trust.dev`:
- `@c2pig/lab-contracts`
- `@c2pig/lab-shell`
- `@c2pig/lab-runtime`

Each lab repo ships a project `.npmrc` referencing `${NODE_AUTH_TOKEN}`:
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
3. Verify with `node scripts/dev-workspace.mjs --dry-run` (never prints or leaks tokens).

---

## 3. Bootstrap Multi-Repo Workspace (`scripts/dev-workspace.mjs`)

From `0trust.dev/`, use `scripts/dev-workspace.mjs` to clone accessible `c2pig/*` repos, check `.npmrc`, link local `@c2pig/*` packages, and run the local router + labs:

```bash
# 1. Inspect planned workspace actions without touching disk
node scripts/dev-workspace.mjs --dry-run

# 2. Clone all accessible public lab repos (gracefully skips private repos if unauthenticated)
node scripts/dev-workspace.mjs --dir ..

# 3. Also clone template + upstream reference pillars (optional)
node scripts/dev-workspace.mjs --dir .. --include-upstream

# 4. Link local packages/@c2pig/* into selected labs for live package iteration
node scripts/dev-workspace.mjs --dir .. --repos data-byok,secops-soar --skip-clone --link-packages

# 5. Run local router (8787) + Hub (5173) + selected labs on non-colliding ports
node scripts/dev-workspace.mjs --dir .. --repos data-byok,secops-soar --skip-clone --run
```

### Canonical Local Port Table (Non-Colliding)

Every lab follows `createLabViteConfig()` from `@c2pig/lab-shell/vite`:
- **Web Dev (`vite`)**: `localDevPort` (`5174`–`5182`)
- **API (`tsx server/index.ts`)**: `API_PORT = localDevPort + 1000` (`6174`–`6182`)
- **Vite Preview**: `localDevPort - 1000` (`4174`–`4182`)

| Component / Slug | Repo | Web Port | API Port | Canonical Route |
| :--- | :--- | :---: | :---: | :--- |
| **Local Router** | `c2pig/0trust.dev` (`scripts/dev-workspace.mjs`) | `8787` | — | `http://127.0.0.1:8787/` |
| **Master Hub** | `c2pig/0trust.dev` | `5173` | — | `/` & `/labs` |
| `workforce-journey` | `c2pig/0trust-lab-workforce-journey` | `5174` | `6174` | `/workforce-journey` · `/api/workforce-journey/*` |
| `agentic-transaction` | `c2pig/0trust-lab-agentic-transaction` | `5175` | `6175` | `/agentic-transaction` · `/api/agentic-transaction/*` |
| `data-byok` | `c2pig/0trust-lab-data-byok` | `5176` | `6176` | `/data-byok` · `/api/data-byok/*` |
| `resilience-tabletop` | `c2pig/0trust-lab-resilience-tabletop` | `5177` | `6177` | `/resilience-tabletop` · `/api/resilience-tabletop/*` |
| `secops-resilience` | `c2pig/0trust-lab-secops-resilience` | `5178` | `6178` | `/secops-resilience` · `/api/secops-resilience/*` |
| `devsecops-gatekeeper` | `c2pig/0trust-lab-devsecops-gatekeeper` | `5179` | `6179` | `/devsecops-gatekeeper` · `/api/devsecops-gatekeeper/*` |
| `sase-tunnel` | `c2pig/0trust-lab-sase-tunnel` | `5180` | `6180` | `/sase-tunnel` · `/api/sase-tunnel/*` |
| `secops-soar` | `c2pig/0trust-lab-secops-soar` | `5181` | `6181` | `/secops-soar` · `/api/secops-soar/*` |
| `grc-compliance` | `c2pig/0trust-lab-grc-compliance` | `5182` | `6182` | `/grc-compliance` · `/api/grc-compliance/*` |

> **Contracted Routing (Wave 7):** Only canonical `/api/<slug>/*`, `/<slug>/api/*`, and `/api/auth/me` (with `X-Verified-User-*` upstream headers) are served by `0trust-lab-router`. Legacy `/api/campus/me`, `/api/resilience/*`, root `/api/state`, and `X-Campus-User-*` injection have been retired.

---

## 4. Developing Shared `@c2pig/*` Packages (`npm link`)

When editing `packages/lab-contracts`, `packages/lab-shell`, or `packages/lab-runtime`:

```bash
# In 0trust.dev: build all 3 packages
npm run build:packages

# Link into target lab repos (creates node_modules/@c2pig/* symlinks)
node scripts/dev-workspace.mjs --dir .. --repos data-byok --skip-clone --link-packages

# Run package tests in 0trust.dev and lab tests in the target repo
npm run test:packages
npm --prefix ../0trust-lab-data-byok test
```

When releasing a new package version:
1. Bump `"version"` across `packages/*/package.json` and run `npm install --package-lock-only`.
2. Merge via PR to `main`, then tag `pkg-vX.Y.Z` and push the tag to trigger `.github/workflows/publish-packages.yml`.

---

## 5. Creating a New Standalone Lab (`c2pig/0trust-lab-template`)

1. Generate a repository from [`c2pig/0trust-lab-template`](https://github.com/c2pig/0trust-lab-template) (`Use this template`).
2. Assign a canonical `<slug>` (next unused `localDevPort`, e.g., `5183` / API `6183`).
3. Update `lab.manifest.json`, `package.json`, `vite.config.ts`, `src/`, `server/`, `tests/`, `infra/terraform/`, `.env.example`, and `.github/workflows/deploy.yml`.
4. Add the new manifest to `c2pig/0trust.dev/src/contracts/labManifest.ts` (set `"visibility": "private"` until ready for public catalog listing) and validate with `node scripts/validate-lab-manifests.mjs --local`.
5. Configure repository secrets (`NPM_PACKAGES_TOKEN`, `MANAGED_INFRA_READ_TOKEN`, Cloudflare/GCP WIF deploy secrets) and set `run_terraform_validate: true` in `.github/workflows/ci.yml`.
6. Create `0trust.dev/docs/labs/<slug>.md` and update `0trust.dev/docs/ARCHITECTURE.md`.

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
- [Lab Deep-Dive Specs (`docs/labs/*.md`)](docs/labs/)
