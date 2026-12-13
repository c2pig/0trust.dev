# 0trust.dev Design System (`DESIGN.md`)

> **Identity:** *Clinical Security Workbench* — Light-first, high-trust enterprise UI inspired by Datadog, GitHub, and Stripe Docs, paired with dark-surface (`#0f172a`) code, telemetry, and cryptographic proof viewers.
>
> **Scope:** Canonical design system for [`0trust.dev`](https://0trust.dev) and all 9 `0trust-lab-*` repositories synced via [`scripts/sync-lab-shell.mjs`](scripts/sync-lab-shell.mjs). Pairs with [`docs/EXPERIENCE_BLUEPRINT.md`](docs/EXPERIENCE_BLUEPRINT.md).

---

## 1. Visual Principles

1. **Light-First Canvas, Dark-Reserved Proof:** Default canvases (`#f8fafc`) and surfaces (`#ffffff`) maximize readability for multi-seat SaaS simulations, tables, and policy editors. Dark `#0f172a` (`--bg-code`) is reserved strictly for code blocks, JWT/WebCrypto proofs, and telemetry bars.
2. **Semantic Color Discipline:** Color always encodes system state—never decoration. Use `emerald` for allowed/verified, `amber` for pending/warning/HITL, `crimson` for blocked/revoked/critical, `blue` (`primary`) for interactive actions/info, and `slate` (`neutral`) for inactive/metadata.
3. **Tabular Telemetry Alignment:** All timestamps, latencies (`ms`), HTTP status codes, risk scores, and trace IDs use `--font-mono` with `font-variant-numeric: tabular-nums`.
4. **System-Native Labels Only:** Per [`docs/EXPERIENCE_BLUEPRINT.md`](docs/EXPERIENCE_BLUEPRINT.md) §1.7, never invent synthetic tutorial badges (`ATTESTED`, `2 OPEN`, `DRIFT WATCH`). Use native outcome labels (`Allowed`, `Blocked`, `Pending Approval`, `Checks passed`, `403 Forbidden`).
5. **Zero Hardcoded Hex in TSX:** Components must reference CSS classes or CSS custom properties (`var(--*)`), never raw hex literals.

---

## 2. CSS Architecture

Styles are split into two **synced** layers and one **local** layer:

| File | Synced Across All Labs? | Purpose |
| :--- | :---: | :--- |
| [`src/styles/tokens.css`](src/styles/tokens.css) | **Yes** | `:root` CSS custom properties (colors, typography, spacing, radii, shadows, z-index). |
| [`src/styles/shell.css`](src/styles/shell.css) | **Yes** | Base reset, navbar, buttons, badges, cards, tables, modals, `RoleSwitcherBar`, `XRayTelemetryDrawer`, and `@0trust/lab-shell` primitives (`ds-*`). |
| [`src/index.css`](src/index.css) | **Yes** | Canonical entry point importing `tokens.css` and `shell.css`. |
| `src/styles/lab.css` *(optional per repo)* | **No (Local)** | Lab-specific layout rules (e.g., `.secops-*`) so labs never mutate synced files. |

---

## 3. Design Tokens (`src/styles/tokens.css`)

### 3.1 Surfaces, Borders & Text (Light-First)

| Token | Value | Usage |
| :--- | :--- | :--- |
| `--bg-canvas` | `#f8fafc` | Page background canvas |
| `--bg-surface` | `#ffffff` | Cards, panels, tables, navbar, slide-over drawers |
| `--bg-elevated` | `#f1f5f9` | Subtle wells, table headers, hover fills, segmented tracks |
| `--border-subtle` | `#e2e8f0` | Default hairline borders & dividers |
| `--border-strong` | `#cbd5e1` | Interactive control borders, secondary buttons |
| `--text-primary` | `#0f172a` | Headings, primary labels, active nav |
| `--text-secondary` | `#475569` | Body copy, descriptions, table cells |
| `--text-muted` | `#64748b` | Captions, timestamps, metadata |

### 3.2 Dark Code & Telemetry Surface

| Token | Value | Usage |
| :--- | :--- | :--- |
| `--bg-code` | `#0f172a` | Code proof blocks, dark observability bar |
| `--bg-code-elevated` | `#1e293b` | Pills, headers, and hover rows inside dark blocks |
| `--border-code` | `#334155` | Hairlines inside dark code/telemetry blocks |
| `--text-code` | `#e2e8f0` | Primary monospace text on `--bg-code` |
| `--text-code-muted` | `#94a3b8` | Secondary labels on `--bg-code` |

### 3.3 Semantic Status Accents

Each semantic tone provides 4 coordinated tokens: base (`--accent-<tone>`), tint (`-dim`), border (`-border`), and accessible ink (`-ink`, WCAG AA on `-dim`).

| Tone | Base | Dim | Border | Ink | Meaning |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `primary` | `#2563eb` | `#eff6ff` | `#bfdbfe` | `#1e40af` | Primary CTA, info, active selection |
| `emerald` | `#059669` | `#ecfdf5` | `#a7f3d0` | `#065f46` | Allowed, verified, healthy, checks passed |
| `amber` | `#d97706` | `#fef3c7` | `#fde68a` | `#92400e` | Pending HITL, warning, degraded, drift |
| `crimson` | `#dc2626` | `#fef2f2` | `#fecaca` | `#991b1b` | Blocked, denied (`403`), revoked, critical |
| `neutral` | `#64748b` | `#f1f5f9` | `#cbd5e1` | `#334155` | Inactive, draft, archived, neutral metadata |

### 3.4 Typography Scale & Spec Table (+10% Scaled Baseline)

All typography tokens are scaled `+10%` from the original `14px` baseline (`14px → 15.5px`) for improved workbench readability.

- **Fonts:** `--font-sans` (`Inter`, system-ui fallback) for UI; `--font-mono` (`JetBrains Mono`, monospace fallback) for code, IDs, HTTP methods, and telemetry (paired with `.tabular` / `font-variant-numeric: tabular-nums`).
- **Line Heights:** `--leading-tight` (`1.2`), `--leading-snug` (`1.35`), `--leading-normal` (`1.55`), `--leading-relaxed` (`1.65`).
- **Weights:** `--weight-regular` (`400`), `--weight-medium` (`500`), `--weight-semibold` (`600`), `--weight-bold` (`700`).

| Token | Size *(+10%)* | Previous | Weight | Line Height | Usage |
| :--- | :---: | :---: | :---: | :---: | :--- |
| `--text-2xs` | `11.5px` | `10.5px` | `600` | `1.35` | Micro-labels, code language tags, compact pills |
| `--text-xs` | `12.5px` | `11.5px` | `600` | `1.35` | `StatusBadge`, eyebrow labels, table headers, timestamps |
| `--text-sm` | `13.5px` | `12.5px` | `500–600` | `1.5` | Secondary copy, nav links, buttons, `CodeProofBlock` |
| `--text-base` | `15.5px` | `14px` | `400` | `1.55` | Body default (`html, body`), form controls, table cells |
| `--text-md` | `16.5px` | `15px` | `700` | `1.35` | `SurfaceCard` titles, hero lead copy |
| `--text-lg` | `17.5px` | `16px` | `700` | `1.35` | `InspectionDrawer` titles, brand title |
| `--text-xl` | `22px` | `20px` | `700` | `1.2` | Section titles (`h2`) |
| `--text-2xl` | `28.5px` | `26px` | `700` | `1.2` | Page titles (`h1`), mobile hero |
| `--text-3xl` | `37.5px` | `34px` | `800` | `1.2` | Desktop hero headline |

### 3.5 Spacing, Radii & Z-Index

- **Spacing Scale (`4px` base):** `--space-1` (`4px`), `--space-2` (`8px`), `--space-3` (`12px`), `--space-4` (`16px`), `--space-5` (`20px`), `--space-6` (`24px`), `--space-8` (`32px`), `--space-12` (`48px`).
- **Radii:** `--radius-sm` (`6px`), `--radius-md` (`10px`), `--radius-lg` (`12px`), `--radius-full` (`9999px`).
- **Z-Index Layers:** `--z-navbar` (`50`), `--z-drawer` (`60`, sticky bottom X-Ray), `--z-slideover` (`70`, right-docked inspection), `--z-modal` (`100`).

---

## 4. Shared UI Primitives (`@0trust/lab-shell`)

Exported from [`src/shell/index.ts`](src/shell/index.ts):

| Component | Source | Blueprint Role |
| :--- | :--- | :--- |
| `LabLeaseGuard` | [`src/components/LabLeaseGuard.tsx`](src/components/LabLeaseGuard.tsx) | Turnstile + 1h sandbox lease gate |
| `RoleSwitcherBar` | [`src/components/RoleSwitcherBar.tsx`](src/components/RoleSwitcherBar.tsx) | 2–3 seat switcher with live badges (`bar` / `dropdown`) |
| `XRayTelemetryDrawer` | [`src/components/XRayTelemetryDrawer.tsx`](src/components/XRayTelemetryDrawer.tsx) | Sticky-bottom Security Audit Feed + Decoded Proof |
| `StatusBadge` | [`src/components/ds/StatusBadge.tsx`](src/components/ds/StatusBadge.tsx) | Semantic status pill (`allowed`, `blocked`, `warn`, `info`, `neutral`) |
| `SurfaceCard` | [`src/components/ds/SurfaceCard.tsx`](src/components/ds/SurfaceCard.tsx) | Standard workspace panel with optional header & actions |
| `CodeProofBlock` | [`src/components/ds/CodeProofBlock.tsx`](src/components/ds/CodeProofBlock.tsx) | Dark-surface code/JWT/JSON viewer with copy button |
| `InspectionDrawer` | [`src/components/ds/InspectionDrawer.tsx`](src/components/ds/InspectionDrawer.tsx) | Right-docked slide-over (`Signals → Analyze → Act`) |
| `ApprovalDecisionCard` | [`src/components/ds/ApprovalDecisionCard.tsx`](src/components/ds/ApprovalDecisionCard.tsx) | HITL / Break-Glass / CISO sign-off card |
| `SegmentedControl` | `packages/lab-shell/src/ds/SegmentedControl.tsx` | Unified light-first segmented toggle (`Guided \| Self-drive`, layout views) |
| `WorkbenchHeader` | `packages/lab-shell/src/ds/WorkbenchHeader.tsx` | Sticky Adaptive Lab Shell header (`[← All Labs]` + title + actions) |
| `SelfDriveMissionStrip` | `packages/lab-shell/src/ds/SelfDriveMissionStrip.tsx` | Self-drive mission progress cards with `StatusBadge` and step checklist |
| `LocatedStepBanner` | `packages/lab-shell/src/ds/LocatedStepBanner.tsx` | Aligned `Showing where to do` banner with `Back to Guided` action |

---

## 5. Living Styleguide

View all tokens, states, and interactive primitives live at **`/design-system`** (implemented in [`src/pages/DesignSystemPage.tsx`](src/pages/DesignSystemPage.tsx)).
