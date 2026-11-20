# Multi-Agent Build System (`0trust.dev`)

This directory codifies the **4-agent least-privilege build workflow** for `0trust.dev`. Each agent has a narrowly scoped responsibility, explicit read/write boundaries, and a structured handoff contract.

---

## Roles & Least-Privilege Matrix

| # | Role | File | Permissions | Primary Responsibility | Handoff Artifact |
| :-: | :--- | :--- | :--- | :--- | :--- |
| 1 | **Product & Experience Owner** | [`roles/product-owner.md`](roles/product-owner.md) | Read-only | Scopes sprint goals into 3-step UX flows, Red-Team scenarios, and acceptance criteria | Sprint Spec |
| 2 | **Security & Ecosystem Architect** | [`roles/security-architect.md`](roles/security-architect.md) | Read-only (multi-repo) | Aligns lab contracts & protocol payloads with sibling repos and defines security invariants | Contract & Security Spec |
| 3 | **Full-Stack Builder** | [`roles/engineer.md`](roles/engineer.md) | Read + Write + Shell | Implements `src/`, `functions/`, `infra/`, updates Mermaid diagrams, runs typecheck & build | Diff + Verification Report |
| 4 | **Reviewer & Compliance Gatekeeper** | [`roles/reviewer.md`](roles/reviewer.md) | Read-only | Audits diff against specs, security invariants, and `diagram-check.yml` CI rules | `APPROVE` / `CHANGES_REQUESTED` |

---

## Orchestration Flow

```mermaid
flowchart LR
    User["User Goal / Sprint"] --> PO["1. Product Owner<br/>(Read-only)"]
    PO -->|"Sprint Spec"| SA["2. Security Architect<br/>(Read-only, 6 repos)"]
    SA -->|"Contract & Security Spec"| Gate{"Optional Human<br/>Spec Approval"}
    Gate -->|"Approved"| ENG["3. Full-Stack Builder<br/>(Write + Shell)"]
    ENG -->|"Diff + Build Proof +<br/>Updated Diagrams"| REV["4. Reviewer Gatekeeper<br/>(Read-only)"]
    REV -->|"CHANGES_REQUESTED<br/>(max 2-3 cycles)"| ENG
    REV -->|"APPROVE"| PR["Ready for PR / Merge"]
```

### Guardrails & Handoff Rules

1. **No Spec, No Code**: The `engineer` must not start modifying `src/`, `functions/`, or `infra/` until both the `product-owner` Sprint Spec and `security-architect` Contract Spec are complete.
2. **Least Privilege**: Only `engineer` has write and shell execution permissions. `product-owner`, `security-architect`, and `reviewer` are strictly read-only.
3. **Diagram Sync Gate**: Any PR touching `src/`, `functions/`, `infra/`, or `.github/workflows/` **must** update `docs/ARCHITECTURE.md` (and `docs/labs/*.md` / `README.md` as applicable) per [`AGENTS.md`](../AGENTS.md) and [`.github/workflows/diagram-check.yml`](../.github/workflows/diagram-check.yml).
4. **Bounded Revision Loop**: Cap `engineer` ↔ `reviewer` revision cycles at **3 iterations**. If unresolved after 3 cycles, escalate the open blockers to the human owner.
5. **Cross-Repo Contract Fidelity**: `security-architect` reads sibling repositories (`../cross-cloud-agent-identity`, `../iam-demo`, `../agent-governance`, `../now-erp-overlay-app`, `../managed-infrastructure`) so `src/contracts/ecosystemContracts.ts` mirrors real schemas and policies rather than invented mock data.

---

## How to Run This Team

- **Interactive (Antigravity / Multi-Agent Session)**: Load each file under `.agents/roles/` as the system prompt for its corresponding subagent (`product-owner`, `security-architect`, `engineer`, `reviewer`), preserving the read-only vs. write tool permissions in the matrix above.
- **Targeted Sprint Execution**: Point the orchestrator at a milestone in [`docs/BUILD_PLAN.md`](../docs/BUILD_PLAN.md) (for example, Sprint 9 `/workforce-journey`, Sprint 10 `/secops-resilience`, or Sprint 11 Live Cloud Mode).
- **Optional Split for Sprint 11**: When implementing Turnstile, KV rate-limiting, and cross-repo `repository_dispatch` automation, you may run two parallel `engineer` instances—one scoped to `src/` and one scoped to `functions/` + `infra/` + `.github/workflows/`.
