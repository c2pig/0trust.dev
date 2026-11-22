# `0trust.dev` Minimum Lab UX & Layout Standard

This specification defines the **minimum standardized layout, cognitive learning flow, and engineering contract** for all interactive labs on [`lab.0trust.dev`](https://lab.0trust.dev/) and [`0trust.dev`](https://0trust.dev/).

---

## 1. Naming & Catalog Convention (Title-Only, No `Lab N:`)

- **Never use `Lab N:` or `Value Stream N:` prefixes in user-facing UI** (hub cards, launch buttons, page headers, or ARIA labels).
- Always lead with the **descriptive capability/outcome title** directly:
  - `Controlled AI Financial Actions` (instead of `Lab 1: ...` / `Value Stream 1`)
  - `Workforce Identity Lifecycle & 15m JIT` (instead of `Lab 1: ...`)
  - `Data Classification, Masking & BYOK Crypto-Shredding` (instead of `Lab 7: ...`)
  - `Chaos & Cyber Resilience Tabletop Simulator` (instead of `Lab 9: ...`)
- **Why**: Numbering creates false ordering, breaks when new labs are added out of sequence, and clutters narrow/mobile headers.

---

## 2. Cognitive Learning Sequence (Required 4-Phase Arc)

Every lab must enable a learner's mental process in this explicit sequence—never allowing a user to click through pre-configured "happy-path" defaults without understanding *why* or *how*:

| Phase | Step / Mechanism | What the Learner Does | What the UI Must Provide |
| :--- | :--- | :--- | :--- |
| **1. Acquiring / Discovery** | **Mental-Model Strip + Inline Node Inspector** | Scans the 3–5 architectural hops (`Actor → Boundary → Vault/Policy → Target`) before touching controls. | A live flow strip + clickable **inline** node inspector explaining: *(a) Plain-English role*, *(b) Threat it stops*, and *(c) Live data at this hop*. |
| **2. Processing / Understanding** | **Unprotected Baseline + Micro-Check** | Runs an unprotected/baseline action first to observe the actual leak, bypass, or blast radius, then connects the dots. | Concrete before/after diff or failure proof + a 1-question **"Connect the Dots"** check with explanatory feedback on both right and wrong answers. |
| **3. Practicing / Applying** | **Unconfigured / Vulnerable Defaults → Safe Failure** | Configures controls from an `OFF` or risky default (e.g., `Shared Platform Key`, `Classifier ON / Tokenizer OFF`), triggers real errors/attacks, and adjusts from feedback. | Distinct intermediate states (`BYPASSED`, `DETECT ONLY`, `MISCONFIG`, `403 BLOCKED`, `PROTECTED`) and real browser/edge execution (e.g., WebCrypto, HTTP 403/200). |
| **4. Reflecting / Evaluating** | **Session Journey + Architecture Debrief** | Reviews the exact mistakes and fixes they triggered, answers a realistic design-review pushback, and distills portable rules. | Dynamic **Your Session Journey** (`⚡` mistakes → `✓` recoveries), an **Architecture Debrief** question, and **3 Portable Invariants**. |

---

## 3. The 4-Zone Minimum Lab Layout Contract

All labs share a single 4-zone shell using **normal document scrolling** (never `height: 100dvh; overflow: hidden` inner scroll containers that trap buttons behind drawers).

```text
┌─────────────────────────────────────────────────────────────────────────┐
│ ZONE 1: COMPACT RESPONSIVE HEADER (Title-Only, No "Lab N:")             │
│ [← All Labs]  <Descriptive Lab Title>   [1]→[2]→[3]→[4]       [Reset]   │
├─────────────────────────────────────────────────────────────────────────┤
│ ZONE 2: LIVE MENTAL-MODEL STRIP + INLINE NON-BLOCKING INSPECTOR         │
│ Goal: <1-sentence outcome>                                              │
│ [1. Source] ──(state)──▶ [2. Gate] ──(state)──▶ [3. Vault] ──▶ [4. Dest]│
│ ▾ Inline Inspector Band (when a node is clicked; no dimming backdrop)   │
├──────────────────────────┬──────────────────────────────────────────────┤
│ ZONE 3A: CONTROLS (~34%) │ ZONE 3B: INTERACTIVE STAGE (~66%)            │
│ • Unconfigured/risky     │ • Live verification & before/after diff      │
│   defaults               │ • Mistake-driven feedback callouts           │
│ • Scenario inputs        │ • Micro-check / Architecture Debrief         │
│ • Attack probe CTA       │ • [← Back]  [Next →]                         │
├──────────────────────────┴──────────────────────────────────────────────┤
│ ZONE 4: STICKY BOTTOM TELEMETRY DRAWER (In normal flow, bottom: 0)      │
│ Collapsed: [● Latest Event Ticker]             [Inspect Telemetry (N) ▲]│
│ Expanded:  [Security Audit Feed] [Raw Trace & Crypto Proof (W3C/JSON)]  │
└─────────────────────────────────────────────────────────────────────────┘
```

### Zone Rules & Responsive Behavior

1. **Zone 1 — Header**:
   - Single compact row on desktop (`>= 1080px`). Below `1080px`, step pills wrap cleanly onto row 2 so the full `<h1>` title never truncates into ellipsis and no step pills clip horizontally.
2. **Zone 2 — Live Mental-Model Strip**:
   - Replaces multi-paragraph text banners with a 1-sentence goal + 3–5 clickable nodes.
   - **Non-blocking inline inspector**: Clicking a node opens an inline 3-column band directly beneath the strip (never a centered modal with a dimmed backdrop that hides the diagram). Dismissible via `Close ✕`, clicking the node again, or `Escape`.
   - **Step-scoped state**: Ephemeral red-team attack probes (e.g., `AKIA KEY → 403 BLOCKED → DROPPED`) must clear automatically when advancing to subsequent steps so stale `DROPPED` arrows never bleed into later stages.
   - **Narrow viewports (`<= 860px`)**: Collapse the horizontal node row into a clean 2×2 grid with zero horizontal overflow.
3. **Zone 3 — 2-Column Workspace**:
   - Left column (`~34%`) for inputs, policy toggles, and attack probes; right column (`~66%`) for live proof, tables, and checks. Stacks to 1 column below `900px`.
   - Retire redundant right-hand `Live Security Audit Log` sidebars in favor of Zone 4.
4. **Zone 4 — Unified Sticky Bottom Telemetry Drawer**:
   - Placed at the end of normal document flow with `position: sticky; bottom: 0`. Because `.workspace` precedes `.telemetry-drawer` in DOM flow, scrolling to the bottom of the page **always** uncovers 100% of Zone 3 buttons above the drawer—both collapsed and expanded.
   - Provides two tabs: **Security Audit Feed** (human-readable event timeline) and **Raw Trace & Proof** (W3C `traceparent`, `correlation_id`, and JSON/crypto/JWT payloads).

---

## 4. Engineering & Accessibility Invariants

- **Single Source of Truth for Crypto/Tokens**: All displayed hashes, tokens, and JWT claims must derive from one deterministic function (never mix live WebCrypto digests with hardcoded placeholder strings across actions).
- **Keyboard & Screen Reader Floor**:
  - Use `<header>`, `<main>`, `<aside>`, `<section>`, `<footer>` landmarks and a skip link to `#lab-main`.
  - Node inspector buttons toggle `aria-expanded="true|false"`.
  - Locked progression buttons (`Next →`) use `aria-disabled="true"` with a polite `aria-live` explanation rather than native `disabled` so keyboard users can discover why a step is locked.
  - Telemetry tabs use `role="tablist"` / `role="tab"` with `aria-selected` + a non-color border underline indicator (WCAG 1.4.1), and never place headings inside `<summary>` elements.

---

## 5. Reusable PR Checklist (New & Refactored Labs)

- [ ] **Title-Only**: No `Lab N:` or `Value Stream N:` prefix in hub card, CTA, page `<h1>`, or `aria-label`.
- [ ] **Zone 2 Mental Model**: 3–5 node strip with live state badges + inline non-blocking inspector + step-scoped probe cleanup.
- [ ] **No Auto-Pass Defaults**: Controls start unconfigured (`OFF`) or in a risky default so the learner must observe failure before proving defense.
- [ ] **4-Phase Arc**: Includes Baseline/Risk → Micro-Check → Practice/Safe-Failure → Step 4 Session Journey & Debrief.
- [ ] **Unified Telemetry**: Uses sticky bottom drawer (Audit Feed + Raw Trace/Proof) with normal document scroll—verified at both `1280×800` (drawer expanded) and `680×680` (no horizontal clipping).
- [ ] **Diagram Sync**: Updated `docs/ARCHITECTURE.md` / `docs/diagrams/*.svg` if UX flows or routes changed.
