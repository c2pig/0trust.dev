# Handover Build Plan: Virtual Event Hall (Phase 1) & Progressive Lab Migration (Phase 5)

> **Purpose:** Historical handover design document for **Phase 1** (Lab Directory UI) and **Phase 5** (Progressive Lab Migration across `c2pig/0trust.dev` and `c2pig/0trust-lab-*`).
> **Completion Note (Waves 4–7):** All phases are complete and live. The directory route is `/labs` (`LabDirectoryPage.tsx`, `lab.0trust.dev/`), the Okta group is `temp-security-pass`, shared packages are published as `@c2pig/lab-{contracts,shell,runtime}` (replacing `sync-lab-shell.mjs` and `@0trust/lab-shell`), and `0trust-jit-access-cleanup` runs hourly. See [`docs/ARCHITECTURE.md`](ARCHITECTURE.md) and [`ONBOARDING.md`](../ONBOARDING.md) for current architecture.

---

## 1. Architectural Context & Decisions Locked In

### 1.1 End-to-End Architecture
The solution turns `0trust.dev` into a **Virtual Event Hall** where unauthenticated visitors browse 9 Lab Booths, register as **12-hour temporary employees** via the **"HR Department"**, and access protected labs through **Cloudflare Zero Trust**.

1. **Public Zone (Event Hall):**
   * Unauthenticated visitors land on the Event Hall, browse all 9 booths grouped into **2 tracks**:
     * **Track 1 — Security & Governance:** Lab 1 (`workforce-journey`), Lab 2 (`agentic-transaction`), Lab 4 (`devsecops-gatekeeper`), Lab 7 (`data-byok`), Lab 8 (`grc-compliance`).
     * **Track 2 — SecOps & CISO:** Lab 3 (`secops-resilience`), Lab 5 (`sase-tunnel`), Lab 6 (`secops-soar`), Lab 9 (`resilience-tabletop`).
   * Visitors can open a **Lab Description Modal** and click **"HR Department"** to self-register.
2. **Identity & Provisioning (Phases 2 & 4 — Context Only):**
   * **Microsoft Entra** owns self-registration + out-of-the-box Email OTP verification.
   * **Okta** (`Integrator Free`, ≤ 10 concurrent users) acts as the federated Workforce Hub: inbound federation (`Okta --OIDC/SAML--> Entra`) **JIT-provisions** the user into Okta on first login and displays the **Okta App Dashboard** (`Lab 1..9` tiles).
   * **SCIM is NOT used** (labs are stateless and do not store local user databases).
   * **12-Hour Cleanup Worker (Phase 4):** Hourly Cloudflare Worker Cron deprovisions expired (`> 12h`) users via REST APIs across **Entra (Graph API)**, **Okta (Users API)**, and **Cloudflare Access (API)**.
3. **Zero Trust Edge Gate (Phase 2 — Context Only):**
   * **Cloudflare Access** protects `lab.0trust.dev/*` at the edge (delegating auth to Okta). Direct links to `lab.0trust.dev/<slug>` from non-employees are blocked and redirected/linked back to `Event Hall → HR Department`.
4. **Dynamic Role Personalization (Phase 3 — Context Only):**
   * `0trust-lab-router` (`workers/lab-router/src/index.ts`) decodes the verified visitor's **actual name** from Cloudflare's `Cf-Access-Jwt-Assertion` header (never a hardcoded mock name).
   * `@0trust/lab-shell` (`src/components/RoleSwitcherBar.tsx`) highlights the lab's designated security/governance role as **`{ActualUserName} · {roleLabel} (You)`** while keeping all trigger/operator roles (e.g., `Kieran Patel · MLSecOps`) **unlocked** so a single visitor can trigger an event and then switch to their security role to respond.

### 1.2 Free-Tier Constraints
* **Cloudflare Zero Trust Free:** 50 seats (recycled by 12h cleanup).
* **Okta Integrator Free:** 10 active users, non-production (recycled by 12h cleanup; expected traffic `< 10 users/day`).
* **Entra External ID / ID Free:** 50,000 MAU free.

---

## 2. Phase 1 Build Plan: Virtual Event Hall Page (Zero Disruption)

### Goal & Expected Outcome
* Visitors can navigate to `/event-hall` (or toggle/preview from `0trust.dev`) without affecting existing `HomePage` or `lab.0trust.dev/*` behavior.
* Displays an interactive **Virtual Event Hall** floor with all 9 Lab Booths organized into **Security & Governance** and **SecOps & CISO** tracks, a **Lab Description Modal**, and an **"HR Department"** onboarding CTA.

### Key Files in `c2pig/0trust.dev`
* `src/contracts/labManifest.ts` — Single Source of Truth (`LIVE_LAB_MANIFESTS`, `LabManifest`, `LabSeatDescriptor`, `resolveLabTargetUrl`).
* `src/types.ts` — Add `'event-hall'` to `AppRoute`.
* `src/App.tsx` — Extend `detectInitialRoute()` and `navigate()` to render `<EventHallPage />` at `/event-hall`.
* `src/components/Navbar.tsx` — Add navigation link/entry point to Event Hall (alongside Home & Observability).
* `src/pages/EventHallPage.tsx` *(new)* — Event Hall floor UI.
* `src/components/event-hall/` *(new)* — Booth card, Lab Description Modal, HR Department Drawer/Modal.

### Step-by-Step Implementation Tasks

1. **Extend `labManifest.ts` with Track & Primary Role Metadata (Non-Breaking):**
   * Add optional/required metadata fields to `LabManifest` in `src/contracts/labManifest.ts`:
     * `hallTrack: 'security-governance' | 'secops-ciso'`
     * `primarySecuritySeatId: string` (maps to `seat.id` in `seats[]`):
       * `workforce-journey`: `'priya-secops'` (`SecOps`)
       * `agentic-transaction`: `'ai-sec'` (`AI Sec`)
       * `devsecops-gatekeeper`: `'appsec-gate'` (`AppSec`)
       * `data-byok`: `'dpo-kms'` (`DPO · KMS Console`)
       * `grc-compliance`: `'auditor'` (`GRC Auditor`)
       * `secops-resilience`: `'soc-commander'` (`SOC Lead`) or `'ciso-cosigner'` (`CISO`)
       * `sase-tunnel`: `'net-admin'` (`Network Sec`)
       * `secops-soar`: `'soc-analyst'` (`SOC Tier 2`)
       * `resilience-tabletop`: `'ciso-cosigner'` (`CISO`)
   * Verify `LIVE_LAB_MANIFESTS` typechecks cleanly.

2. **Add Route Support in `src/types.ts` and `src/App.tsx`:**
   * Update `AppRoute` in `src/types.ts` to include `'event-hall'`.
   * Update `detectInitialRoute()` in `src/App.tsx` to match `/event-hall` (and `#event-hall`).
   * Update `navigate()` in `src/App.tsx` so `'event-hall'` pushes `/event-hall` via `window.history.pushState` instead of calling `redirectToStandaloneLab()`.
   * Render `<EventHallPage />` when `route === 'event-hall'`.

3. **Build `EventHallPage` & Booth Components:**
   * **Header / Hall Banner:**
     * Title: Virtual Event Hall / Zero Trust Expo.
     * Visitor Badge Indicator: Shows current state (`Visitor (Logged Out)` in Phase 1; later wired to employee session state) + **"Visit HR Department"** CTA button.
   * **Two-Track Booth Grid:**
     * **Section 1: Security & Governance** (Labs 1, 2, 4, 7, 8).
     * **Section 2: SecOps & CISO** (Labs 3, 5, 6, 9).
     * Each Booth Card shows: Lab title, `domainLabel`, target security role preview (e.g., `Your Role: SecOps` / `Your Role: CISO`), trigger role preview (e.g., `Trigger: Kieran Patel · MLSecOps`), and an **"Inspect Booth"** button.
   * **Lab Description Modal:**
     * Opens when clicking a booth card.
     * Displays full `manifest.description`, archetype badge, the 2–3 seats (highlighting which role the visitor will act as vs. trigger roles), and two actions:
       1. **"Register at HR Department"** (configured via env/prop URL pointing to Okta-initiated Entra registration in Phase 2; in Phase 1 can link to a placeholder/info state or configurable `VITE_HR_ONBOARDING_URL`).
       2. **"Enter Lab Booth ↗"** (calls `resolveLabTargetUrl(manifest)` so existing labs remain directly testable during Phase 1).

4. **Verification (Phase 1):**
   * Run `npm run typecheck`, `npm test`, and `npm run build` in `c2pig/0trust.dev`.
   * Verify `/`, `/observability`, `/event-hall`, and all 9 lab redirects work locally without regressions.
   * Note: If only UI/copy/pages change without altering trust boundaries or KV prefixes, add `skip-diagram-check` label to the PR per `0trust.dev/AGENTS.md` (or update `docs/ARCHITECTURE.md` if adding `/event-hall` to the UX flow diagram).

---

## 3. Phase 5 Build Plan: Progressive Lab Migration (Labs 2–9)

### Goal & Expected Outcome
* Roll out **Cloudflare Access gating**, **Okta App Dashboard tiles**, and **personalized `@0trust/lab-shell` (`{ActualName} · {Role}`)** across **all 9 labs** in controlled waves—after **Phase 2–4** have been validated on **Lab 1 (`workforce-journey`)**.
* Zero downtime for remaining labs during each wave.

### Prerequisites (Completed in Phases 2–4)
* **Phase 2:** Entra self-registration + Okta JIT federation + Cloudflare Access tested end-to-end on Lab 1.
* **Phase 3:** `0trust-lab-router` exposes verified user identity (`name`, `email`) from `Cf-Access-Jwt-Assertion`; `RoleSwitcherBar.tsx` in `0trust.dev` supports `currentUserName` + `isAssignedSecurityRole` personalization and has been verified on Lab 1.
* **Phase 4:** 12-hour Cleanup Worker is running and tested against Entra + Okta + Cloudflare Access.

### Wave-by-Wave Migration Plan

#### Wave 1 — Security & Governance Labs (`Labs 2, 4, 7, 8`)
Target repos:
* `c2pig/0trust-lab-agentic-transaction` (Lab 2 — `AI Sec`)
* `c2pig/0trust-lab-devsecops-gatekeeper` (Lab 4 — `AppSec`)
* `c2pig/0trust-lab-data-byok` (Lab 7 — `DPO · KMS Console`)
* `c2pig/0trust-lab-grc-compliance` (Lab 8 — `GRC Auditor`)

Steps per lab in Wave 1:
1. **Sync `@0trust/lab-shell` from `0trust.dev`:**
   ```bash
   node scripts/sync-lab-shell.mjs --write --repo <repo-name>
   ```
   Pass the authenticated user's name and `primarySecuritySeatId` into `RoleSwitcherBar` in the lab's main page (or via shared shell context).
2. **Create Okta App Tile:**
   * Add OIDC/Bookmark app in Okta for `https://lab.0trust.dev/<slug>` and assign to the `temp-event-employee` group/rule.
3. **Enable Cloudflare Access Policy:**
   * Add `lab.0trust.dev/<slug>*` to the Cloudflare Access Application (or per-lab Access policy) requiring the Okta `temp-event-employee` session.
4. **Verify Wave 1:**
   * Confirm direct incognito access to `lab.0trust.dev/<slug>` is blocked and redirects to Okta/Event Hall.
   * Confirm logged-in temp employee sees the lab tile in Okta, opens the lab, and sees `{ActualName} · {Role} (You)` in `RoleSwitcherBar` while trigger roles remain clickable.

#### Wave 2 — SecOps & CISO Labs (`Labs 3, 5, 6, 9`)
Target repos:
* `c2pig/0trust-lab-secops-resilience` (Lab 3 — `SOC Lead` / `CISO`)
* `c2pig/0trust-lab-sase-tunnel` (Lab 5 — `Network Sec`)
* `c2pig/0trust-lab-secops-soar` (Lab 6 — `SOC Tier 2`)
* `c2pig/0trust-lab-resilience-tabletop` (Lab 9 — `CISO`)

Steps: Repeat the exact same 4 steps from Wave 1 for Labs 3, 5, 6, and 9.

#### Wave 3 — Hardening & Final Switches
Once all 9 labs are live behind `lab.0trust.dev` + Okta + Cloudflare Access:
1. **Lock Down Raw `*.pages.dev` Origin URLs:**
   * Prevent bypassing `lab.0trust.dev` via direct `https://0trust-lab-*.pages.dev` URLs (either via Cloudflare Access on the `.pages.dev` hostnames or a shared header check between `0trust-lab-router` and Pages Functions, matching how Cloud Run already enforces `X-Lab-Router-Secret`).
2. **Decide on `LEASE_GATED_LABS` (`LabLeaseGuard`):**
   * Evaluate whether to keep the 10-minute Turnstile `LabLeaseDO` (`LEASE_GATED_LABS=all`) as an API quota guard inside each lab, or disable it (`LEASE_GATED_LABS=""`) so the 12-hour Employee Login is the single UX gate.
3. **Architecture Diagram Sync:**
   * Update `0trust.dev/docs/ARCHITECTURE.md` and `docs/diagrams/platform_capability_zoomin.svg` (and affected lab `docs/ARCHITECTURE.md` files) in the same PR per `0trust.dev/AGENTS.md`.
   * Run `node scripts/sync-lab-shell.mjs --check` to confirm all 9 repos are in sync.

---

## 4. Guardrails for the Receiving Agent
* **Never commit directly to `main`:** Always create a feature branch, open a PR, pass CI (`diagram-check.yml`, `ci.yml`), and merge.
* **Never hardcode a mock user name** (like `"KB"`) in `RoleSwitcherBar.tsx`—always derive it from the verified session (`Cf-Access-Jwt-Assertion`) with a clean fallback to the default `persona` in `labManifest.ts`.
* **Keep all role-switcher seats unlocked:** Personalization highlights the user's security/governance seat, but trigger/operator seats must remain clickable for single-user simulation.
