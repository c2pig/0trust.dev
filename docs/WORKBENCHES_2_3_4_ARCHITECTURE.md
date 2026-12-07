# Workbenches 2, 3 & 4 — Detailed Infrastructure & Split-View Architectures

> **Shared Standard Across All 4 Workbenches:**
> - **Parallel Routes:** `https://new-lab.0trust.dev/<workbench>` (existing `0trust.dev` and `lab.0trust.dev/*` remain 100% untouched).
> - **UX Contract:** Adaptive Split View (`Op/Eng Task Screen` left → Good + Bad events → `In-App Product-Clone Control Plane` right), 4 Broken-by-Default Missions with Dual Assertions (`Bad Blocked ✅` AND `Good Allowed ✅`), zero self-triggers in Control Plane, and `@c2pig/lab-shell` tokens.
> - **Real Service Boundary Rule:** Use real cloud/SaaS APIs for **stateless cryptographic, inspection, or webhook primitives** (GCP Cloud KMS, GCP Cloud DLP, Cloudflare R2 Object Lock, Tines Free webhooks, optional Sigstore Rekor), while keeping **stateful per-session controls** (SCIM directory, SoD rules, OPA Rego patches, per-session SASE/DNS policies, 2-of-2 quorum) isolated in Cloud Run + Firestore (`1h TTL`) so concurrent visitors never collide.
> - **Combined Budget (All 4 Workbenches):** **`< $10/mo` total** (all Cloud Run services scale to zero `min_instance_count = 0`; shared Cloud KMS keyring, Firestore Native, Cloudflare Access/Pages/Workers, and Grafana Cloud OTLP).

---

## 1. Workbench 2 · Workforce Identity & Zero Standing Privilege

- **Repository:** `c2pig/0trust-workforce-identity` · **Route:** `https://new-lab.0trust.dev/workforce-identity`
- **Consolidates:** Legacy Lab 1 (`workforce-journey`) + Legacy Lab 9 (`resilience-tabletop`)
- **Product-Clone Control Plane:** **Okta Identity Threat Protection & System Log + Out-of-Band 2-of-2 FIDO2 Break-Glass Vault**

```mermaid
flowchart TB
  subgraph Edge["Plane 1 · Edge Zero Trust Front Door"]
    Router["0trust-lab-router (new-lab.0trust.dev/workforce-identity)<br/>Cloudflare Access RS256 + X-Verified-User-*"]
    SPA["Cloudflare Pages: 0trust-workforce-identity<br/>Left: FinCore ERP + SRE Failover Task Screen<br/>Right: Okta System Log / ITP + 2-of-2 Break-Glass Vault"]
    Router --> SPA
  end

  subgraph IdentityCore["Plane 2 · Identity, PAM & Cryptographic Signing"]
    IAM["Cloud Run: zerotrust-lab-workforce-identity (min=0)<br/>SCIM 2.0 Directory + OPA/Rego SoD Engine (SOD-FIN-001)<br/>+ 15m JIT PAM Broker"]
    KMS["GCP Cloud KMS (ECDSA P-256)<br/>Signs 15m JIT JWTs + OpenID CAEP session-revoked SETs"]
    WebAuthn["WebAuthn FIDO2 Verifier (@simplewebauthn/server)<br/>(2-of-2 Dual-Custody SRE + CISO Quorum)"]
    IAM --- KMS
    IAM --- WebAuthn
  end

  subgraph ProtectedTargets["Plane 3 · Downstream Protected Resources (Real Enforcement)"]
    ERP["Cloud Run: zerotrust-fincore-erp (IAM-Locked · min=0)<br/>Validates KMS JIT JWT + checks Firestore CAEP revocations<br/>(Allows SG 200; flags DE impossible travel; enforces 401 after CAEP)"]
    R2["Cloudflare R2 Bucket (Real Object Lock · COMPLIANCE)<br/>Defeats ransomware delete probes with HTTP 403 R2_IMMUTABILITY_HELD"]
  end

  subgraph StateObs["Plane 4 · State & Observability"]
    FS["Firestore Native (lab:workforce:<sid> · 1h TTL)<br/>SCIM state, JIT requests, CAEP SETs, 2-of-2 quorum & audit_log"]
    OTLP["Grafana Cloud OTLP (/v1/traces & /v1/logs)"]
  end

  Router -->|"/api/workforce-identity/*"| IAM
  IAM -->|"Verified JIT JWT"| ERP
  IAM -->|"WORM Delete Probe / Restore"| R2
  IAM <--> FS
  ERP <--> FS
  Router & IAM & ERP -.->|"W3C traceparent OTLP"| OTLP
```

### Key Dual-Assertion Missions (Workbench 2)
1. **M1 · Zero Standing Privilege & SoD:** Standing admin export blocked (`403`) & self-approval blocked by `SOD-FIN-001` **AND** Manager-approved 15m JIT token lets Maya complete a normal Singapore export (`200 OK`).
2. **M2 · Impossible Travel → CAEP Universal Logout:** Replayed Frankfurt (`DE`) JIT export triggers anomaly → SecOps fires signed **OpenID CAEP `session-revoked` SET** (`401` on compromised session) **AND** unaffected Finance Manager session stays active (`200 OK`).
3. **M3 · Ransomware Backup Immutability (Real R2 WORM):** Adversary delete probe hits real **Cloudflare R2 Object Lock (`COMPLIANCE`)** and fails (`403 R2_IMMUTABILITY_HELD`) **AND** golden snapshot RPO stays `0 min`.
4. **M4 · Out-of-Band 2-of-2 Break-Glass Quorum:** Unilateral break-glass fails (`403`) **AND** independent SRE (1/2) + CISO FIDO2 (2/2) co-signatures unlock warm-standby failover (`200 OK`) with zero SRE-config override shortcut.

---

## 2. Workbench 3 · Cloud-Native DevSecOps & Continuous GRC

- **Repository:** `c2pig/0trust-devsecops-supply-chain` · **Route:** `https://new-lab.0trust.dev/devsecops-supply-chain`
- **Consolidates:** Legacy Lab 4 (`devsecops-gatekeeper`) + Legacy Lab 8 (`grc-compliance`)
- **Product-Clone Control Plane:** **Aikido AppSec + OPA Admission Gate + Vanta/Drata Continuous Compliance Workbench**

```mermaid
flowchart TB
  subgraph Edge["Plane 1 · Edge Zero Trust Front Door"]
    Router["0trust-lab-router (new-lab.0trust.dev/devsecops-supply-chain)<br/>Cloudflare Access RS256 + X-Verified-User-*"]
    SPA["Cloudflare Pages: 0trust-devsecops-supply-chain<br/>Left: GitHub PR Runner + Multi-Cloud Config Console<br/>Right: Aikido/OPA Admission + Vanta/Drata GRC Matrix"]
    Router --> SPA
  end

  subgraph SupplyChain["Plane 2 · CI/CD Scanner, OPA Gate & Cryptographic Attestation"]
    CI["Cloud Run: zerotrust-lab-devsecops (min=0)<br/>PR & IaC Scanner Pipeline<br/>(Syft SBOM, Gitleaks Secrets, Checkov IaC, CycloneDX AI-BOM)"]
    OPA["OPA / Rego WASM Admission Gate<br/>(policies/admission.rego · require_pinned_sha,<br/>block_secrets, block_public_acl, require_cosign_oidc)"]
    KMS["GCP Cloud KMS (ECDSA P-256)<br/>Keyless Cosign-style Attestation Signing"]
    Rekor["Sigstore Public Good Rekor (Optional · Best-Effort)<br/>rekor.sigstore.dev (Synthetic identity only; zero visitor PII;<br/>clickable search.sigstore.dev/?logIndex=... proof)"]
    CI --> OPA --> KMS
    KMS -.->|"Opt-in / Non-blocking Anchor"| Rekor
  end

  subgraph GRCPlane["Plane 3 · Live Cloud Posture Collector & Fail-Closed Compliance Gate"]
    Posture["Cloud Posture Evaluator<br/>(Compares Expected Baseline vs. Live Observed Config:<br/>IAM_MFA_BYPASS, BACKUP_WORM_DISABLED, PII_UNMASKED)"]
    Mapper["Regulatory Clause Mapper<br/>(BNM RMiT · ISO/IEC 27001:2022 · NIST CSF 2.0)"]
    Gate409["Fail-Closed Sign-Off Gate<br/>(Computes SHA-256 evidence digest;<br/>blocks drifted sign-off with HTTP 409 EVIDENCE_DRIFT_MISMATCH)"]
    Posture --> Mapper --> Gate409
  end

  subgraph StateObs["Plane 4 · State & Observability"]
    FS["Firestore Native (lab:devsecops:<sid> · 1h TTL)<br/>Immutable PR admission log, signed attestations, posture history"]
    OTLP["Grafana Cloud OTLP (/v1/traces & /v1/logs)"]
  end

  Router -->|"/api/devsecops-supply-chain/*"| CI
  Router -->|"/api/devsecops-supply-chain/grc/*"| Posture
  CI & OPA & Gate409 <--> FS
  Router & CI & Posture -.->|"W3C traceparent OTLP"| OTLP
```

### Key Dual-Assertion Missions (Workbench 3)
1. **M1 · Block Unpinned Actions & Hardcoded Secrets:** Patch OPA/Rego clauses so poisoned PRs (`@v2` mutable Action, Gitleaks `AKIA...`) fail (`403`) **AND** clean SHA-pinned PR `#422` passes with a KMS-signed Cosign attestation (`200 OK`, with optional non-blocking **Sigstore Rekor** anchor).
2. **M2 · Block IaC Public S3 & Unpinned AI-BOM:** Checkov `CKV_AWS_20` public ACL & unpinned CycloneDX prompt digest are denied (`403`) **AND** compliant Terraform + signed AI-BOM build passes (`200 OK`).
3. **M3 · Live Cloud Drift → Fail-Closed `409` Audit Gate:** Cloud Engineer disables R2 WORM (`BACKUP_WORM_DISABLED`) → Auditor attempts sign-off and hits `409 EVIDENCE_DRIFT_MISMATCH` **AND** compliant `IAM_MFA_BYPASS` control signs off cleanly (`200 OK`).
4. **M4 · End-to-End Remediation & Evidence Attestation:** Cloud Engineer restores baseline → fresh SHA-256 evidence digest clears BNM RMiT 10.67 / ISO A.8.13 / NIST PR.DS-10 for `100%` signed readiness.

---

## 3. Workbench 4 · SASE, Data Security & SecOps SOAR

- **Repository:** `c2pig/0trust-sase-data-secops` · **Route:** `https://new-lab.0trust.dev/sase-data-secops`
- **Consolidates:** Legacy Lab 5 (`sase-tunnel`) + Legacy Lab 6 (`secops-soar`) + Legacy Lab 7 (`data-byok`)
- **Product-Clone Control Plane:** **Cloudflare One (Access + DNS) + AWS KMS / Cloud DLP Vault + Splunk ES & Tines SOAR Storyboard**

```mermaid
flowchart TB
  subgraph Edge["Plane 1 · Edge Zero Trust Front Door"]
    Router["0trust-lab-router (new-lab.0trust.dev/sase-data-secops)<br/>Cloudflare Access RS256 + X-Verified-User-*"]
    SPA["Cloudflare Pages: 0trust-sase-data-secops<br/>Left: Remote Browser/WARP + KYC/BI Portal + External Actor<br/>Right: Cloudflare One + Cloud DLP/KMS Vault + Splunk/Tines SOAR"]
    Router --> SPA
  end

  subgraph SASEPlane["Plane 2 · SASE Edge Policy & Zero-Ingress Origin"]
    SASE["Cloud Run: zerotrust-lab-sase-data-secops (min=0)<br/>Per-Session Access Posture Gate (WARP, FDE, OS)<br/>+ Gateway DNS Sinkhole"]
    Origin["IAM-Locked Private Origin (Zero Public Ingress)<br/>Reachable ONLY via authenticated SASE tunnel path"]
    SASE -->|"Valid Posture (200)"| Origin
  end

  subgraph DataPlane["Plane 3 · Real GCP Cloud DLP & Per-Tenant BYOK Crypto Vault"]
    DLP["GCP Sensitive Data Protection (Cloud DLP API)<br/>Keyless GCP SA IAM · Free <= 1 GiB/mo<br/>• content.inspect (blocks raw AKIA/keys → 403)<br/>• content.deidentify (KMS-wrapped CRYPTO_DETERMINISTIC tok_*)<br/>+ Deterministic offline CI fallback"]
    Crypto["GCP Cloud KMS + WebCrypto BYOK Envelope Engine<br/>(AES-GCM-256 DEK wrapped by per-tenant AES-KW KEK:<br/>tenant-apac-01, tenant-emea-99, tenant-amer-42)"]
    DLP --> Crypto
  end

  subgraph SOARPlane["Plane 4 · SIEM Sigma Engine & Real Tines SOAR Webhook"]
    Sigma["Real Sigma Detection Engine<br/>(Matches Impossible Travel, Credential Stuffing, Canary Access<br/>amid normal 200 baseline traffic)"]
    Tines["Tines Free Edition (Real SaaS SOAR Story)<br/>Receives webhook → executes HMAC-SHA256 signed callback<br/>for CAEP Logout + WAF ASN Block (4s timeout + local fallback)"]
    Sigma -->|"Live Webhook"| Tines
    Tines -->|"Signed Callback (story_run_guid)"| SASE
  end

  subgraph StateObs["Plane 5 · State & Observability"]
    FS["Firestore Native (lab:sase-data-secops:<sid> · 1h TTL)<br/>Access+DNS logs, tenant KEK states, WAF blocks, Sigma incidents"]
    OTLP["Grafana Cloud OTLP (/v1/traces & /v1/logs)"]
  end

  Router -->|"/api/sase-data-secops/*"| SASE
  SASE --- DLP
  SASE & DLP & Crypto & Sigma <--> FS
  SASE & DLP & Crypto -.->|"Structured Telemetry"| Sigma
  Router & SASE & Sigma -.->|"W3C traceparent OTLP"| OTLP
```

### Key Dual-Assertion Missions (Workbench 4)
1. **M1 · SASE Posture & Shadow-AI DNS Sinkhole:** Unmanaged BYOD returns `403 ACCESS_DENIED` and `shadow-llm-upload.example` sinkholes to `NXDOMAIN (0.0.0.0)` **AND** managed WARP laptop reaches private ERP (`200`) + `api.github.com` resolves (`NOERROR`).
2. **M2 · Real GCP Cloud DLP Masking & Secret Blocking:** Raw AWS key in KYC form is blocked by `content.inspect` (`403`) **AND** normal KYC submits cleanly with BI/LLM analyst receiving only deterministic `tok_*` tokens from `content.deidentify` (`200`, zero raw PII).
3. **M3 · Surgical Per-Tenant BYOK Crypto-Shredding:** DPO shreds `tenant-apac-01` KEK → APAC decrypt returns `410 CRYPTO_SHREDDED_KEY_REVOKED` **AND** sibling `tenant-emea-99` / `tenant-amer-42` reads continue returning `200 OK` (zero cross-tenant blast radius).
4. **M4 · Live Sigma Detection → Real Tines SOAR Containment:** External credential stuffing / impossible-travel session triggers Sigma alert → Analyst triggers real **Tines Free SOAR Story** (`CAEP Logout` + `WAF ASN Block` via HMAC-signed callback, with 4s fallback) **AND** normal Tokyo corporate session remains `200 OK`.

---

## 4. Combined Multi-Workbench Infrastructure Cost (`< $10/mo` Total)

All 4 Workbenches share the same core cloud foundation:

| Shared Platform Resource | Used By | Est. Monthly Cost |
| :--- | :--- | :---: |
| **Cloudflare Pages, Workers (`0trust-lab-router`), Access, AI Gateway, R2 WORM** | All 4 Workbenches + `new.0trust.dev` | `$0.00` |
| **GCP Cloud Run (scale-to-zero `min=0` services)** | W1 (3), W2 (2), W3 (1), W4 (1) | `$0.00 – $1.20` |
| **GCP Cloud KMS (1 shared keyring, 1–2 ECDSA P-256 keys)** | W1, W2, W3, W4 | `~$0.15` |
| **GCP Sensitive Data Protection (Cloud DLP API, `<= 1 GiB/mo` free)** | W4 | `$0.00` |
| **GCP Firestore Native (`1h TTL` per-session collections)** | All 4 Workbenches | `$0.00 – $0.50` |
| **Google Vertex AI (`Gemini 2.5 Flash`) + Model Armor** | W1 (Agentic AI) | `$1.50 – $3.50` |
| **Tines Free Edition (3 live workflows) + Sigstore Public Rekor** | W3, W4 | `$0.00` |
| **Entra External ID + Okta Integrator + Grafana Cloud OTLP** | All 4 Workbenches | `$0.00` |
| **Combined Platform Total (All 4 Workbenches)** | **Hard alerts at `$5` / `$8` + daily KV cap** | **`$1.65 – $5.35/mo`** *(well under `$10/mo`)* |
