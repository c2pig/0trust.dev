# Lab 9 Architecture: Chaos & Cyber Resilience Tabletop Simulator (`/resilience-tabletop`)

> **Zoom Level:** 2.5 (Lab Assembly + Infrastructure Mapping)  
> **Parent Overview:** [`docs/ARCHITECTURE.md`](../ARCHITECTURE.md)  
> **Architecture SVG:** [`docs/diagrams/resilience_tabletop_architecture.svg`](../diagrams/resilience_tabletop_architecture.svg)

---

## 1. End-to-End Lab + `managed-infrastructure` Zoom-In

```mermaid
flowchart TB
    User["CISO / Resilience Lead (0trust.dev Lab UI)"]

    subgraph S1 ["Stage 1: Crisis Injection & Blast Radius"]
        Scen["Crisis Scenarios (Ransomware DB / Region+IdP 503 / Insider Tamper)"]
        Map["Blast Radius Map (Primary DB, IdP, App Edge, R2 Vault, Warm-Standby)"]
        Scen --> Map
    end

    subgraph S2 ["Stage 2: Recovery & Containment Controls"]
        R2["Cloudflare R2 Object Lock (COMPLIANCE, 30d WORM)"]
        Failover["Warm-Standby Promotion (Quorum >= 2 Failed Probes)"]
        BG["Dual-Custody Break-Glass (2-of-2 FIDO2, 15m Max TTL)"]
        Deny["Fail-Closed Gates (403 ObjectLockComplianceViolation / 403 BREAK_GLASS_QUORUM_REQUIRED)"]
        R2 --> Deny
        BG --> Deny
    end

    subgraph S3 ["Stage 3: Deterministic RTO/RPO Scorecard"]
        Engine["evaluateTabletopOutcome(scenario, choices)"]
        SLA["SLA Tier (PLATINUM / GOLD / BREACH)"]
        Timeline["Exportable Post-Incident Timeline + Audit Log"]
        Engine --> SLA --> Timeline
    end

    subgraph Infra ["Provisioned by managed-infrastructure & 0trust.dev/infra/terraform"]
        TF_Edge["Cloudflare Pages, KV, DNS, Load Balancer"]
        TF_R2["Cloudflare R2 Bucket + Object Lock COMPLIANCE Policy"]
    end

    User --> Scen
    Map --> R2
    Map --> Failover
    Map --> BG
    R2 --> Engine
    Failover --> Engine
    BG --> Engine
    TF_Edge -.->|"Hosts"| User
    TF_R2 -.->|"Enforces WORM"| R2
```

---

## 2. Distributed Repo & Infrastructure Ownership

| Lab Stage | Plain-English Purpose | Owning Application Repo | Provisioning Infrastructure |
| :--- | :--- | :--- | :--- |
| **Stage 1: Crisis Injection & Blast Radius** | Simulate ransomware, region+IdP outage (`503`), or insider tamper | [`0trust.dev`](https://github.com/c2pig/0trust.dev) (`src/engine/resilienceTabletopEngine.ts`) | `0trust.dev/infra/terraform` (Cloudflare Health Checks) |
| **Stage 2: Recovery & Containment** | Prove R2 Object Lock WORM, Warm-Standby quorum failover, and 2-of-2 Break-Glass | [`0trust.dev`](https://github.com/c2pig/0trust.dev) (`src/pages/ResilienceTabletopPage.tsx`) | `managed-infrastructure` + Cloudflare R2 Object Lock |
| **Stage 3: Deterministic Scorecard** | Compute RTO/RPO against enterprise SLAs & export post-incident timeline | [`0trust.dev`](https://github.com/c2pig/0trust.dev) (`src/contracts/resilienceContract.ts`) | `$0.00` Guided Sandbox (Client-side deterministic engine) |

---

## 3. Security & Immutability Invariants Enforced

1. **Cloudflare R2 Object Lock (`COMPLIANCE` mode)**:
   - Backups carry `object_lock_mode: 'COMPLIANCE'` and `retain_until_iso` (`now + 30d`).
   - Any `DELETE`, `BYPASS_GOVERNANCE`, or retention-shortening call fails closed with **`403 ObjectLockComplianceViolation`** (even for root/admin) and logs `R2_IMMUTABILITY_HELD`.
2. **Warm-Standby Failover Quorum**:
   - Secondary region (`us-west-2`) promotion requires `>= 2` consecutive failed health probes plus explicit failover state transition, restoring from the latest verified R2 immutable snapshot (`RPO = 5m`, `RTO = 12m`).
3. **Dual-Custody Break-Glass (IdP-Independent)**:
   - When the primary IdP is unreachable (`503`), single-actor password bypass is denied with **`403 BREAK_GLASS_QUORUM_REQUIRED`** (`BREAK_GLASS_DENIED`).
   - Valid break-glass requires **`2-of-2` hardware FIDO2/WebAuthn** dual custody with a **15-minute max TTL** and emits `BREAK_GLASS_INVOKED`.
4. **Deterministic RTO/RPO SLA Classification**:
   - `PLATINUM`: `RTO <= 30m`, `RPO <= 15m`, `score >= 85`
   - `GOLD`: `RTO <= 60m`, `RPO <= 60m`, `score >= 65`
   - `BREACH`: Any configuration failing Gold thresholds (e.g., unlocked/governance backup or cold rebuild + IdP lockout).
