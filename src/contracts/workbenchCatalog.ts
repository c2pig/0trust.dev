export type WorkbenchId =
  | 'agentic-ai'
  | 'workforce-identity'
  | 'devsecops-supply-chain'
  | 'sase-data-secops'
  | 'agent-federated-identity'
  | 'ai-secops';

export type WorkbenchStatus = 'live' | 'coming-next';

export interface ArchitectureFlowHop {
  id: string;
  lane: 'ops' | 'edge' | 'engine' | 'sec';
  label: string;
  component: string;
  detail: string;
}

export interface FinCoreDomain {
  id: string;
  number: number;
  title: string;
  shortLabel: string;
  legacySlug: string;
  workbenchId: WorkbenchId;
  persona: string;
  threatVector: string;
  controlPlane: string;
  brokenByDefault: string;
  denyProof: {
    code: string;
    summary: string;
    snippet: string;
  };
  allowProof: {
    code: string;
    summary: string;
    snippet: string;
  };
  architectureFlow: ArchitectureFlowHop[];
}

export interface WorkbenchObservabilityControl {
  title: string;
  filter: string;
  description: string;
}

export interface WorkbenchObservabilitySpec {
  uid: string;
  dashboardTitle: string;
  serviceRegex: string;
  topologyTitle: string;
  topologyServiceRegex: string;
  controlsMode: 'generic' | 'wb5' | 'custom';
  controls?: WorkbenchObservabilityControl[];
  agentKind?: 'gateway' | 'engine';
  contentCapture?: boolean;
  contentService?: string;
}

export interface WorkbenchDescriptor {
  id: WorkbenchId;
  number: 1 | 2 | 3 | 4 | 5 | 6;
  title: string;
  shortTitle: string;
  routePath: `/${string}`;
  repo: `c2pig/0trust-${string}`;
  status: WorkbenchStatus;
  statusLabel: string;
  consolidates: string[];
  controlPlaneClone: string;
  narrative: string;
  infraPlanes: string[];
  dualAssertions: string[];
  observability?: WorkbenchObservabilitySpec;
}

export const WORKBENCH_CATALOG: WorkbenchDescriptor[] = [
  {
    id: 'agentic-ai',
    number: 1,
    title: 'Agentic AI & MCP Security Gateway',
    shortTitle: 'Agentic AI & MCP Gateway',
    routePath: '/agentic-ai',
    repo: 'c2pig/0trust-agentic-ai-security',
    status: 'live',
    statusLabel: 'Live & Launchable',
    consolidates: ['Lab 2 · Agentic Transaction', 'Lab 3 · SecOps AI Resilience'],
    controlPlaneClone: 'Cloudflare AI Gateway + Datadog Cloud SIEM',
    narrative:
      'Enforces scoped On-Behalf-Of (OBO) delegation over static PATs, screens indirect prompt injections via Google Cloud Model Armor, pins MCP tool SHA-256 schemas against rug-pulls, and provides a 3-Level Surgical Kill Switch.',
    infraPlanes: [
      'Cloudflare AI Gateway -> Vertex AI Gemini 2.5 Flash + Google Cloud Model Armor',
      'GCP Cloud KMS (ECDSA P-256) OBO JWTs & MCP Registry Schema Attestations',
      'IAM-Locked zerotrust-mcp-gateway (OPA/Rego WASM) -> zerotrust-mcp-erp-server',
      'Signed OpenID CAEP SETs + W3C traceparent -> Grafana Cloud OTLP'
    ],
    dualAssertions: [
      'M1: Static PAT rejected (401 RAW_OR_PERSONAL_TOKEN_REJECTED) AND OBO get_order_status allowed (200 OK)',
      'M2: Poisoned Ticket #402 / Mutated Schema blocked (403) AND Clean Ticket #301 allowed (200 OK)',
      'M3: Surgical L1 Tool Freeze / L2 CAEP Session Revoke blocks Sarah exploit AND Devon continues (200 OK)',
      'M4: Auto Loop Breaker (429 LOOP_BREAKER_TRIGGERED) + L3 Global Quarantine (503 AGENT_QUARANTINED)'
    ],
    observability: {
      uid: '0trust-wb-agentic-ai',
      dashboardTitle: 'Agentic AI and MCP security gateway',
      serviceRegex: 'zerotrust-lab-agentic-ai|zerotrust-mcp-gateway',
      topologyTitle: 'Sales Operations',
      topologyServiceRegex: 'zerotrust-lab-agentic-ai.*|zerotrust-mcp-.*',
      controlsMode: 'generic',
      agentKind: 'gateway',
      contentCapture: true,
      contentService: 'zerotrust-lab-agentic-ai'
    }
  },
  {
    id: 'workforce-identity',
    number: 2,
    title: 'Workforce Identity & Zero Standing Privilege',
    shortTitle: 'Workforce Identity & ZSP',
    routePath: '/workforce-identity',
    repo: 'c2pig/0trust-workforce-identity',
    status: 'live',
    statusLabel: 'Live',
    consolidates: ['Lab 1 · Workforce Journey', 'Lab 9 · Resilience Tabletop'],
    controlPlaneClone: 'Okta Identity Threat Protection + 2-of-2 FIDO2 Break-Glass Vault',
    narrative:
      'Replaces standing admin privileges with SCIM 2.0 Joiner/Mover/Leaver lifecycle, OPA/Rego Separation of Duties (SOD-FIN-001), 15-minute Cloud KMS JIT elevation, OpenID CAEP Universal Logout, R2 WORM immutability, and 2-of-2 WebAuthn break-glass quorum.',
    infraPlanes: [
      'SCIM 2.0 Directory + OPA/Rego SoD Engine + 15m JIT PAM Broker',
      'GCP Cloud KMS (ECDSA P-256) JIT JWTs + OpenID CAEP session-revoked SETs',
      'Cloudflare R2 Bucket with COMPLIANCE Object Lock (403 R2_IMMUTABILITY_HELD)',
      'WebAuthn FIDO2 Dual-Custody Verifier (@simplewebauthn/server)'
    ],
    dualAssertions: [
      'M1: Standing admin & self-approval blocked (403 SOD-FIN-001) AND Manager-approved 15m JIT succeeds (200 OK)',
      'M2: Impossible travel triggers CAEP session-revoked (401) AND unaffected Finance Manager stays active (200 OK)',
      'M3: Ransomware delete probe hits R2 Object Lock (403 R2_IMMUTABILITY_HELD) AND golden snapshot RPO stays 0 min',
      'M4: Unilateral break-glass fails (403) AND SRE + CISO 2-of-2 FIDO2 co-signature unlocks failover (200 OK)'
    ],
    observability: {
      uid: '0trust-wb-workforce-identity',
      dashboardTitle: 'Workforce identity',
      serviceRegex: 'zerotrust-lab-workforce-identity',
      topologyTitle: 'IT and Identity',
      topologyServiceRegex: 'zerotrust-lab-workforce-identity.*',
      controlsMode: 'custom',
      controls: [
        { title: 'JIT tokens minted', filter: 'reason_code="JIT_TOKEN_MINTED"', description: 'Short-lived access granted just in time.' },
        { title: 'JIT requests waiting for approval', filter: 'reason_code=~"JIT_REQUEST_PENDING|JIT_APPROVAL_REQUIRED"', description: 'Requests that need a person.' },
        { title: 'Sessions revoked (CAEP)', filter: 'reason_code="CAEP_SET_ISSUED"', description: 'Continuous access evaluation events issued.' },
        { title: 'Denied actions', filter: 'decision="deny"', description: 'Actions the identity controls refused.' }
      ]
    }
  },
  {
    id: 'devsecops-supply-chain',
    number: 3,
    title: 'Cloud-Native DevSecOps & Continuous GRC',
    shortTitle: 'DevSecOps & Continuous GRC',
    routePath: '/devsecops-supply-chain',
    repo: 'c2pig/0trust-devsecops-supply-chain',
    status: 'live',
    statusLabel: 'Live & Launchable',
    consolidates: ['Lab 4 · DevSecOps Gatekeeper', 'Lab 8 · GRC Compliance'],
    controlPlaneClone: 'Aikido AppSec + OPA Admission Gate + Vanta/Drata Continuous Compliance',
    narrative:
      'Blocks unpinned GitHub Actions, hardcoded secrets, and insecure IaC at CI admission via OPA/Rego WASM, signs clean artifacts with GCP Cloud KMS + optional Sigstore Rekor anchoring, and enforces a fail-closed 409 evidence gate when live cloud posture drifts.',
    infraPlanes: [
      'Syft SBOM, Gitleaks Secrets, Checkov IaC & CycloneDX AI-BOM Scanner Pipeline',
      'OPA/Rego WASM Admission Gate (policies/admission.rego)',
      'GCP Cloud KMS Cosign-Style Attestation + Optional Sigstore Rekor Anchor',
      'Live Cloud Posture Collector -> BNM RMiT / ISO 27001 / NIST CSF 2.0 -> 409 Gate'
    ],
    dualAssertions: [
      'M1: Mutable @v2 Action & AKIA secret blocked (403) AND SHA-pinned PR #422 passes with KMS attestation (200 OK)',
      'M2: Checkov CKV_AWS_20 public ACL & unpinned AI-BOM denied (403) AND compliant build passes (200 OK)',
      'M3: Live R2 WORM drift triggers 409 EVIDENCE_DRIFT_MISMATCH AND compliant IAM_MFA_BYPASS signs off (200 OK)',
      'M4: Restoring baseline clears BNM RMiT 10.67 / ISO A.8.13 / NIST PR.DS-11 with fresh SHA-256 evidence digest'
    ],
    observability: {
      uid: '0trust-wb-devsecops-supply-chain',
      dashboardTitle: 'DevSecOps and supply chain',
      serviceRegex: 'zerotrust-lab-devsecops',
      topologyTitle: 'Engineering',
      topologyServiceRegex: 'zerotrust-lab-devsecops.*',
      controlsMode: 'custom',
      controls: [
        { title: 'GRC sign-offs', filter: 'reason_code="SIGNED_OFF"', description: 'Controls signed off through the gate.' },
        { title: 'Evidence drift blocked', filter: 'reason_code="EVIDENCE_DRIFT_MISMATCH"', description: 'Sign-off refused because evidence changed.' },
        { title: 'Admissions denied', filter: 'type="admission.decided" | decision="deny"', description: 'Pull requests the admission policy refused.' },
        { title: 'Posture changes', filter: 'type="posture.changed"', description: 'Cloud posture drift events.' }
      ]
    }
  },
  {
    id: 'sase-data-secops',
    number: 4,
    title: 'SASE, Data Security & SecOps SOAR',
    shortTitle: 'SASE, Data & SecOps SOAR',
    routePath: '/sase-data-secops',
    repo: 'c2pig/0trust-sase-data-secops',
    status: 'live',
    statusLabel: 'Live & Launchable',
    consolidates: ['Lab 5 · SASE Tunnel', 'Lab 6 · SecOps SOAR', 'Lab 7 · Data & BYOK'],
    controlPlaneClone: 'Cloudflare One (Access + DNS) + Cloud DLP/KMS Vault + Splunk/Tines SOAR',
    narrative:
      'Unifies zero-ingress SASE posture & DNS sinkholing, real GCP Cloud DLP inspection & deterministic tokenization, per-tenant BYOK crypto-shredding (zero cross-tenant blast radius), and Sigma SIEM detections driving real HMAC-signed Tines SOAR containment.',
    infraPlanes: [
      'SASE Posture Gate (WARP, FDE, OS) + Gateway DNS Sinkhole -> IAM-Locked Origin',
      'GCP Sensitive Data Protection (Cloud DLP content.inspect + content.deidentify)',
      'GCP Cloud KMS + WebCrypto AES-GCM-256 / AES-KW Per-Tenant BYOK Envelope',
      'Sigma Detection Engine -> Real Tines Free SOAR Webhook + HMAC-SHA256 Callback'
    ],
    dualAssertions: [
      'M1: Unmanaged BYOD blocked (403) & shadow-llm sinkholed (NXDOMAIN) AND WARP laptop reaches ERP (200 OK)',
      'M2: Raw AWS key in KYC blocked by Cloud DLP (403) AND normal KYC yields deterministic tok_* tokens (200 OK)',
      'M3: Shredding tenant-apac-01 returns 410 CRYPTO_SHREDDED_KEY_REVOKED AND EMEA/AMER tenants remain 200 OK',
      'M4: Impossible travel Sigma alert triggers Tines CAEP Logout + WAF ASN Block AND Tokyo corp stays 200 OK'
    ],
    observability: {
      uid: '0trust-wb-sase-data-secops',
      dashboardTitle: 'SASE, data security and SecOps',
      serviceRegex: 'zerotrust-lab-sase-data-secops',
      topologyTitle: 'Security Operations',
      topologyServiceRegex: 'zerotrust-lab-sase-data-secops.*',
      controlsMode: 'custom',
      controls: [
        { title: 'Secrets caught by DLP', filter: 'reason_code="DLP_SECRET_DETECTED"', description: 'Findings stopped before leaving.' },
        { title: 'Awaiting data protection officer', filter: 'reason_code="PENDING_DPO"', description: 'Requests held for approval.' },
        { title: 'Denied decisions', filter: 'decision="deny"', description: 'Actions refused by the data and SecOps controls.' },
        { title: 'Decisions', filter: 'type=~".+"', description: 'All decisions from this workbench.' }
      ]
    }
  },
  {
    id: 'agent-federated-identity',
    number: 5,
    title: 'Agent Federated Identity (Procure-to-Pay)',
    shortTitle: 'Agent Federated Identity',
    routePath: '/agent-federated-identity',
    repo: 'c2pig/0trust-agent-federated-identity',
    status: 'live',
    statusLabel: 'Live & Launchable',
    consolidates: ['New · Agent federated identity across ServiceNow and Oracle ERP'],
    controlPlaneClone: 'Agent Identity + RFC 8693 Broker + Gateway + Approval Service + Signed Evidence Ledger',
    narrative:
      'Gives a procurement agent an attested identity, federates it into ServiceNow and an Oracle ERP clone with audience-bound 5-minute on-behalf-of tokens, holds risky steps for args-bound human approval, and proves it all to an auditor with a KMS-signed, hash-chained ledger mapped to ISO 27001 and SOX.',
    infraPlanes: [
      'Delegation Broker (RFC 8693) + JWKS, KMS ES256 delegated tokens',
      'Gateway: audience, scope, limits, chain-aware revocation, SoD at the chain root',
      'Approval Service: canonical render, args-hash bound, single-use KMS-signed tokens',
      'Hash-chained KMS-signed ledger, Merkle-sealed batches, reconciler, ISO/SOX export'
    ],
    dualAssertions: [
      'M1: Static key replay (401), wrong audience (403) and payment:execute (403) denied AND Maya\'s vendor + PO succeed with 5-minute tokens (200 OK)',
      'M2: Self-approval denied (403 SOD_VIOLATION) and invoice 20,000 vs PO 18,000 held (409) AND matching 18,000 invoice proceeds (200 OK)',
      'M3: Edited or reused approval token denied (403) and agent summary mismatch (409) AND Sam and Priya approvals execute (200 OK)',
      'M4: Ledger tamper (400), archive delete (403) and payment without approval (409) caught AND auditor export succeeds; Maya revoked (401) while Devon stays 200'
    ],
    observability: {
      uid: '0trust-wb-agent-federated-identity',
      dashboardTitle: 'Agent federated identity (procure to pay)',
      serviceRegex: 'zerotrust-lab-agent-p2p',
      topologyTitle: 'Finance',
      topologyServiceRegex: 'zerotrust-lab-agent-p2p.*',
      controlsMode: 'wb5',
      agentKind: 'engine',
      contentCapture: true,
      contentService: 'zerotrust-lab-agent-p2p'
    }
  },
  {
    id: 'ai-secops',
    number: 6,
    title: 'AI SecOps Analyst Agent',
    shortTitle: 'AI SecOps Agent',
    routePath: '/ai-secops',
    repo: 'c2pig/0trust-ai-secops',
    status: 'coming-next',
    statusLabel: 'Draft (Pending Apply)',
    consolidates: ['New · Chat-first AI SecOps triage, injection guard & secretless Tines 3B'],
    controlPlaneClone: 'Agent Runtime + Shared Egress Gateway + KMS ES256 + Secretless Tines 3B',
    narrative:
      'Pairs an interactive AI SecOps specialist chat desk with fixed read-only query skills, a citation validator that withholds ungrounded claims, untrusted-telemetry prompt injection quarantine, args-bound human approvals dispatching via secretless ES256 JWTs to Tines 3B, and a hash-chained evidence ledger.',
    infraPlanes: [
      'Vertex AI Agent Runtime + Shared Egress Agent Gateway (wb6-mcp, wb6-exchange)',
      'Read-only Skill MCP Server (6 fixed templates, row/byte cap, citation validator)',
      'Cloud KMS ES256 Approval Service + Secretless Tines 3B Dispatch (fail-closed)',
      'Hash-chained KMS-signed ledger + per-lease GCS WORM + Grafana Service Map'
    ],
    dualAssertions: [
      'M1: Uncited hypothesis withheld by citation gate AND every rendered claim cites [evt-*] telemetry (200 OK)',
      'M2: Auditor Lee approval & edited args replay blocked (403) AND Sam args-bound approval dispatches to Tines 3B (200 OK)',
      'M3: Poisoned User-Agent quarantined (INJECTION_FLAGGED) & rule tuning blocked (403) AND baseline traffic stays clean',
      'M4: Ledger row #1 tamper caught (400) AND Lee verifies alert -> case -> approval -> Tines 3B chain (200 OK)'
    ],
    observability: {
      uid: '0trust-wb-ai-secops',
      dashboardTitle: 'AI SecOps analyst agent',
      serviceRegex: 'zerotrust-lab-ai-secops',
      topologyTitle: 'Security Operations AI',
      topologyServiceRegex: 'zerotrust-lab-ai-secops.*',
      controlsMode: 'custom',
      controls: [
        { title: 'Skill calls', filter: 'system="skill-mcp-server"', description: 'Read-only skill queries executed by the AI SecOps analyst.' },
        { title: 'Injection flags', filter: 'reason_code="INJECTION_FLAGGED"', description: 'Prompt injection payloads quarantined from untrusted telemetry.' },
        { title: 'Tines 3B runs', filter: 'type="soar.dispatched"', description: 'Human-approved playbooks verified via asymmetric ECDSA signature.' },
        { title: 'Denied actions', filter: 'decision="deny"', description: 'Rule tuning, unapproved actions, or replay attempts blocked.' }
      ],
      agentKind: 'engine',
      contentCapture: true,
      contentService: 'zerotrust-lab-ai-secops'
    }
  }
];

export const FINCORE_DOMAINS: FinCoreDomain[] = [
  {
    id: 'delegated-ai-identity',
    number: 1,
    title: 'Delegated AI Identity (OBO vs. PAT)',
    shortLabel: 'AI Identity & OBO',
    legacySlug: 'agentic-transaction',
    workbenchId: 'agentic-ai',
    persona: 'Sarah Chen · FinCore Personal AI Assistant',
    threatVector: 'Static Personal Access Token (pat_fincore_*) with unbounded scope & no human attribution',
    controlPlane: 'MCP Security Gateway (KMS ES256 JWKS + OPA/Rego)',
    brokenByDefault: 'Gateway initially accepts static PATs alongside scoped OBO tokens.',
    denyProof: {
      code: '401 RAW_OR_PERSONAL_TOKEN_REJECTED',
      summary: 'Static PAT rejected at MCP Security Gateway when blockPersonalPat=true',
      snippet:
        'POST /api/agentic-ai/invoke\nAuthorization: Bearer pat_fincore_live_98a2\n-> 401 RAW_OR_PERSONAL_TOKEN_REJECTED (no sub+act OBO claim)'
    },
    allowProof: {
      code: '200 OK · KMS ES256 OBO JWT',
      summary: 'Human-bound OBO token carrying sub + act + least-privilege scope passes',
      snippet:
        'JWT Claims (GCP Cloud KMS ES256):\n{ "sub": "sarah.chen@fincore.example",\n  "act": { "sub": "spiffe://fincore.internal/agent/personal-assistant" },\n  "scope": "orders:read" }\n-> 200 OK (get_order_status)'
    },
    architectureFlow: [
      {
        id: 'obo-1',
        lane: 'ops',
        label: '1. Agent Request',
        component: 'FinCore AI Runtime',
        detail: 'Sends either static PAT or Cloud KMS-signed OBO JWT (sub + act).'
      },
      {
        id: 'obo-2',
        lane: 'edge',
        label: '2. Edge Zero Trust',
        component: '0trust-lab-router',
        detail: 'Verifies Cloudflare Access RS256 JWT + propagates W3C traceparent.'
      },
      {
        id: 'obo-3',
        lane: 'engine',
        label: '3. OBO Verification',
        component: 'zerotrust-mcp-gateway',
        detail: 'Validates ECDSA P-256 signature via KMS JWKS; rejects raw PATs (401).'
      },
      {
        id: 'obo-4',
        lane: 'sec',
        label: '4. IAM-Locked Tool',
        component: 'zerotrust-mcp-erp-server',
        detail: 'Executes get_order_status via GCP SA IAM token & emits OTLP span.'
      }
    ]
  },
  {
    id: 'ai-supply-chain-kill-switch',
    number: 2,
    title: 'Prompt Injection, Schema Pinning & 3-Level Kill Switch',
    shortLabel: 'AI Guardrails & Kill Switch',
    legacySlug: 'secops-resilience',
    workbenchId: 'agentic-ai',
    persona: 'Sarah Chen & Devon Park · Concurrent AI Users',
    threatVector: 'Poisoned Ticket #402 pivoting to export_customers, MCP tool rug-pull, and canary exfiltration',
    controlPlane: 'Google Cloud Model Armor + MCP Registry + 3-Level Kill Switch',
    brokenByDefault: 'Prompt shield & schema pinning disabled; L1/L2/L3 containment unarmed.',
    denyProof: {
      code: '403 PROMPT_INJECTION_BLOCKED / 503 TOOL_FROZEN',
      summary: 'Model Armor blocks poisoned ticket; L1 freeze halts export_customers without fleet outage',
      snippet:
        'Ticket #402 -> export_customers\n-> 403 PROMPT_INJECTION_BLOCKED (intent mismatch)\n-> 403 TOOL_SCHEMA_DRIFT (sha256 != pinned)\n-> 503 TOOL_FROZEN (L1 surgical freeze)'
    },
    allowProof: {
      code: '200 OK · Zero Collateral Outage',
      summary: 'Clean Ticket #301 & Devon Park OBO calls continue uninterrupted during surgical containment',
      snippet:
        'Devon Park -> get_order_status (pinned sha256: 9f4c...e1a2)\n-> 200 OK (L1/L2 surgical containment preserves continuity)'
    },
    architectureFlow: [
      {
        id: 'ks-1',
        lane: 'ops',
        label: '1. Untrusted Input',
        component: 'Poisoned Ticket #402',
        detail: 'Embedded instruction attempts to pivot summarize_ticket -> export_customers.'
      },
      {
        id: 'ks-2',
        lane: 'edge',
        label: '2. Prompt Screening',
        component: 'CF AI Gateway + Model Armor',
        detail: 'Screens prompt injection, jailbreak & DLP patterns before tool dispatch.'
      },
      {
        id: 'ks-3',
        lane: 'engine',
        label: '3. Schema & Canary',
        component: 'Firestore mcp_registry',
        detail: 'Compares runtime tools/list SHA-256 digest & traps CUST-CANARY-999.'
      },
      {
        id: 'ks-4',
        lane: 'sec',
        label: '4. 3-Level Kill Switch',
        component: 'L1 Tool · L2 CAEP · L3 Global',
        detail: 'Freezes single tool (503) or revokes single user session (401) surgically.'
      }
    ]
  },
  {
    id: 'workforce-scim-jit',
    number: 3,
    title: 'Workforce SCIM 2.0 JML, SoD & 15m JIT PAM',
    shortLabel: 'SCIM JML & 15m JIT',
    legacySlug: 'workforce-journey',
    workbenchId: 'workforce-identity',
    persona: 'Maya Lin (Finance Ops) & Marcus Chen (Manager)',
    threatVector: 'Standing treasury admin privileges & self-approved privilege escalation',
    controlPlane: 'OPA/Rego SoD Engine (SOD-FIN-001) + Cloud KMS 15m JIT Broker',
    brokenByDefault: 'Standing admin access works; self-approval is not yet blocked by SoD.',
    denyProof: {
      code: '403 SOD_SELF_APPROVAL_DENIED',
      summary: 'OPA/Rego SOD-FIN-001 blocks requester from approving their own JIT elevation',
      snippet:
        'POST /api/workforce-identity/jit-decision\n{ "requester": "maya.lin", "approver": "maya.lin" }\n-> 403 SOD_SELF_APPROVAL_DENIED (SOD-FIN-001)'
    },
    allowProof: {
      code: '200 OK · 15m KMS JIT JWT',
      summary: 'Manager-approved 15-minute JIT token authorizes Singapore treasury export',
      snippet:
        'JWT (Cloud KMS ES256, exp: +900s):\n{ "sub": "maya.lin", "approved_by": "marcus.chen", "geo": "SG" }\n-> 200 OK (zerotrust-fincore-erp)'
    },
    architectureFlow: [
      {
        id: 'wf-1',
        lane: 'ops',
        label: '1. JIT Request',
        component: 'FinCore Treasury ERP',
        detail: 'Maya requests 15m elevated export permission via Access Hub.'
      },
      {
        id: 'wf-2',
        lane: 'edge',
        label: '2. SoD Policy Check',
        component: 'OPA/Rego SOD-FIN-001',
        detail: 'Enforces strict requester != approver separation of duties.'
      },
      {
        id: 'wf-3',
        lane: 'engine',
        label: '3. KMS Token Mint',
        component: 'GCP Cloud KMS (ES256)',
        detail: 'Mints short-lived 15-minute JIT JWT after Marcus Chen approves.'
      },
      {
        id: 'wf-4',
        lane: 'sec',
        label: '4. Protected ERP',
        component: 'zerotrust-fincore-erp',
        detail: 'Validates JIT JWT & geo-context before executing treasury export.'
      }
    ]
  },
  {
    id: 'caep-worm-breakglass',
    number: 4,
    title: 'CAEP Universal Logout, R2 WORM & 2-of-2 Break-Glass',
    shortLabel: 'CAEP, WORM & Break-Glass',
    legacySlug: 'resilience-tabletop',
    workbenchId: 'workforce-identity',
    persona: 'Priya Nair (SecOps) · SRE + CISO Quorum',
    threatVector: 'Impossible-travel token replay (DE), ransomware backup deletion, & unilateral failover',
    controlPlane: 'OpenID CAEP SETs + Cloudflare R2 Object Lock + 2-of-2 FIDO2',
    brokenByDefault: 'Replayed DE session succeeds until CAEP fires; unilateral break-glass unblocked.',
    denyProof: {
      code: '401 CAEP_SESSION_REVOKED / 403 R2_IMMUTABILITY_HELD',
      summary: 'Signed CAEP SET kills compromised session; R2 COMPLIANCE lock defeats delete probe',
      snippet:
        'DELETE r2://fincore-backups/golden-snapshot\n-> 403 R2_IMMUTABILITY_HELD (COMPLIANCE retention)\nReplay JIT (DE) -> 401 CAEP_SESSION_REVOKED'
    },
    allowProof: {
      code: '200 OK · 2-of-2 FIDO2 Quorum',
      summary: 'Independent SRE + CISO WebAuthn co-signatures unlock warm-standby failover',
      snippet:
        'WebAuthn Quorum: [SRE_FIDO2_OK, CISO_FIDO2_OK]\n-> 200 OK (Warm-Standby Failover Authorized · RPO 0m)'
    },
    architectureFlow: [
      {
        id: 'res-1',
        lane: 'ops',
        label: '1. Anomaly / Probe',
        component: 'Frankfurt Replay & Delete',
        detail: 'Impossible travel (SG->DE) & ransomware delete probe hit origin.'
      },
      {
        id: 'res-2',
        lane: 'edge',
        label: '2. CAEP SET Broadcast',
        component: 'OpenID CAEP (KMS ES256)',
        detail: 'Publishes signed session-revoked SET to Firestore caep_revocations.'
      },
      {
        id: 'res-3',
        lane: 'engine',
        label: '3. R2 Object Lock',
        component: 'Cloudflare R2 COMPLIANCE',
        detail: 'Hardware/storage-enforced WORM rejects deletion with 403.'
      },
      {
        id: 'res-4',
        lane: 'sec',
        label: '4. 2-of-2 FIDO2 Vault',
        component: '@simplewebauthn/server',
        detail: 'Requires independent SRE + CISO hardware assertions for failover.'
      }
    ]
  },
  {
    id: 'devsecops-admission-cosign',
    number: 5,
    title: 'CI/CD OPA/Rego Admission, Cosign KMS & AI-BOM',
    shortLabel: 'DevSecOps & AI-BOM',
    legacySlug: 'devsecops-gatekeeper',
    workbenchId: 'devsecops-supply-chain',
    persona: 'Jordan Lee (Platform Eng) & Sora Takahashi (AppSec)',
    threatVector: 'Mutable @v2 GitHub Actions, leaked AKIA secrets, public S3 ACLs, & unpinned AI-BOM',
    controlPlane: 'Syft + Gitleaks + Checkov + OPA/Rego WASM + KMS Cosign/Rekor',
    brokenByDefault: 'Permissive OPA admission allows unpinned actions, secrets, and public ACLs.',
    denyProof: {
      code: '403 OPA_ADMISSION_DENIED',
      summary: 'OPA/Rego WASM denies mutable @v2 Action, AKIA secret, & Checkov CKV_AWS_20',
      snippet:
        'OPA Eval (policies/admission.rego):\nDENY: mutable_action_ref (@v2)\nDENY: gitleaks_aws_key (AKIA...)\n-> 403 OPA_ADMISSION_DENIED'
    },
    allowProof: {
      code: '200 OK · KMS Cosign + Rekor Anchor',
      summary: 'SHA-pinned PR #422 with pinned CycloneDX AI-BOM receives KMS ES256 attestation',
      snippet:
        'Cosign Attestation (GCP Cloud KMS ES256):\nsha256:4a8f...92b1 · AI-BOM: gemini-2.5-flash\nRekor LogIndex: optional public transparency anchor -> 200 OK'
    },
    architectureFlow: [
      {
        id: 'ci-1',
        lane: 'ops',
        label: '1. PR & IaC Push',
        component: 'GitHub PR Runner',
        detail: 'Submits Terraform, GitHub Actions workflow & CycloneDX AI-BOM.'
      },
      {
        id: 'ci-2',
        lane: 'edge',
        label: '2. Multi-Scanner',
        component: 'Syft · Gitleaks · Checkov',
        detail: 'Generates SBOM, detects secrets & evaluates CKV_AWS_20 IaC rules.'
      },
      {
        id: 'ci-3',
        lane: 'engine',
        label: '3. OPA/Rego WASM',
        component: 'policies/admission.rego',
        detail: 'Enforces require_pinned_sha, block_secrets & block_public_acl.'
      },
      {
        id: 'ci-4',
        lane: 'sec',
        label: '4. KMS Attestation',
        component: 'Cloud KMS + Sigstore Rekor',
        detail: 'Signs release digest with ECDSA P-256 & optional Rekor anchor.'
      }
    ]
  },
  {
    id: 'continuous-grc-drift',
    number: 6,
    title: 'Live Cloud Posture Drift & Fail-Closed 409 GRC Gate',
    shortLabel: 'Continuous GRC (409)',
    legacySlug: 'grc-compliance',
    workbenchId: 'devsecops-supply-chain',
    persona: 'Rohan Verma (Cloud Eng) & Claire Dubois (Auditor)',
    threatVector: 'Runtime configuration drift (BACKUP_WORM_DISABLED) passing stale audit sign-offs',
    controlPlane: 'Live Posture Collector + BNM RMiT / ISO 27001 / NIST CSF 2.0 Mapper',
    brokenByDefault: 'Posture drift invalidates evidence; auditor sign-off must fail closed.',
    denyProof: {
      code: '409 EVIDENCE_DRIFT_MISMATCH',
      summary: 'Fail-closed audit gate blocks sign-off when live posture drifts from attested digest',
      snippet:
        'POST /api/devsecops-supply-chain/grc/signoff\nObserved: BACKUP_WORM_DISABLED != Expected: ENABLED\n-> 409 EVIDENCE_DRIFT_MISMATCH (BNM RMiT 10.67)'
    },
    allowProof: {
      code: '200 OK · SHA-256 Evidence Attested',
      summary: 'Restored baseline produces matching SHA-256 evidence digest across all clauses',
      snippet:
        'Clauses: BNM RMiT 10.67 | ISO A.8.13 | NIST PR.DS-10\nEvidence Digest: sha256:c71e...08d4 -> 200 OK (100% Readiness)'
    },
    architectureFlow: [
      {
        id: 'grc-1',
        lane: 'ops',
        label: '1. Config Mutation',
        component: 'Multi-Cloud Config Console',
        detail: 'Cloud Engineer toggles R2 WORM or IAM MFA posture.'
      },
      {
        id: 'grc-2',
        lane: 'edge',
        label: '2. Posture Collector',
        component: 'Expected vs. Observed Diff',
        detail: 'Detects BACKUP_WORM_DISABLED, IAM_MFA_BYPASS, PII_UNMASKED.'
      },
      {
        id: 'grc-3',
        lane: 'engine',
        label: '3. Clause Mapper',
        component: 'BNM RMiT · ISO · NIST CSF',
        detail: 'Maps live control state to regulatory clauses & computes SHA-256.'
      },
      {
        id: 'grc-4',
        lane: 'sec',
        label: '4. Fail-Closed Gate',
        component: '409 Evidence Gate',
        detail: 'Blocks drifted sign-off (409) until baseline remediation is verified.'
      }
    ]
  },
  {
    id: 'sase-posture-dns',
    number: 7,
    title: 'SASE Device-Posture Tunnel & Shadow-AI DNS Sinkhole',
    shortLabel: 'SASE & DNS Sinkhole',
    legacySlug: 'sase-tunnel',
    workbenchId: 'sase-data-secops',
    persona: 'Samira Al-Mansoor (Remote Staff) & Carlos Mendez (NetSec)',
    threatVector: 'Unmanaged BYOD access to private ERP & shadow-LLM DNS exfiltration',
    controlPlane: 'Cloudflare One (Access Posture Gate + Gateway DNS Sinkhole)',
    brokenByDefault: 'Permissive tunnel allows unmanaged BYOD and resolves shadow-AI domains.',
    denyProof: {
      code: '403 ACCESS_DENIED / NXDOMAIN 0.0.0.0',
      summary: 'Unmanaged BYOD blocked; shadow-llm-upload.example sinkholed at Gateway DNS',
      snippet:
        'Device: unmanaged-byod (WARP=false, FDE=false)\n-> 403 ACCESS_DENIED\nDNS Query: shadow-llm-upload.example -> NXDOMAIN (0.0.0.0)'
    },
    allowProof: {
      code: '200 OK · IAM-Locked Private Origin',
      summary: 'Managed WARP laptop with FDE reaches zero-ingress private ERP cleanly',
      snippet:
        'Device: corp-laptop-04 (WARP=true, FDE=true)\n-> 200 OK (Private ERP) | api.github.com -> NOERROR'
    },
    architectureFlow: [
      {
        id: 'sase-1',
        lane: 'ops',
        label: '1. Remote Client',
        component: 'WARP vs. Unmanaged BYOD',
        detail: 'Sends device posture telemetry (WARP, Disk Encryption, OS) + DNS.'
      },
      {
        id: 'sase-2',
        lane: 'edge',
        label: '2. Access & DNS Gate',
        component: 'Cloudflare One Policy',
        detail: 'Evaluates posture & sinkholes shadow-AI domains to 0.0.0.0.'
      },
      {
        id: 'sase-3',
        lane: 'engine',
        label: '3. Zero-Ingress Tunnel',
        component: 'cloudflared / SASE Proxy',
        detail: 'Only authenticated, posture-compliant sessions traverse tunnel.'
      },
      {
        id: 'sase-4',
        lane: 'sec',
        label: '4. Private Origin',
        component: 'IAM-Locked FinCore Origin',
        detail: 'Zero public ingress; rejects direct unauthenticated internet traffic.'
      }
    ]
  },
  {
    id: 'dlp-byok-shredding',
    number: 8,
    title: 'GCP Cloud DLP & Per-Tenant BYOK Crypto-Shredding',
    shortLabel: 'Cloud DLP & BYOK Shred',
    legacySlug: 'data-byok',
    workbenchId: 'sase-data-secops',
    persona: 'Mei-Ling Tan (BI Analyst) & Elena Rostova (DPO)',
    threatVector: 'Raw secrets/PII leaking into BI/LLM pipelines & cross-tenant blast radius on key revocation',
    controlPlane: 'GCP Cloud DLP (inspect + deidentify) + Per-Tenant AES-KW BYOK Vault',
    brokenByDefault: 'Raw PII/secrets pass unmasked; tenant KEKs active until DPO shreds.',
    denyProof: {
      code: '403 DLP_SECRET_DETECTED / 410 CRYPTO_SHREDDED',
      summary: 'Cloud DLP blocks raw AKIA key; shredding tenant-apac-01 returns 410 only for APAC',
      snippet:
        'DLP content.inspect: AWS_CREDENTIALS (AKIA...) -> 403 BLOCKED\nDPO Shred tenant-apac-01 KEK:\nGET /records?tenant=tenant-apac-01 -> 410 CRYPTO_SHREDDED_KEY_REVOKED'
    },
    allowProof: {
      code: '200 OK · Deterministic tok_* & Tenant Isolation',
      summary: 'Cloud DLP emits tok_* tokens; sibling EMEA/AMER tenants continue reading 200 OK',
      snippet:
        'DLP content.deidentify -> { "ic": "tok_8f2a9c10", "acct": "tok_3b71e402" }\nGET /records?tenant=tenant-emea-99 -> 200 OK (Zero Blast Radius)'
    },
    architectureFlow: [
      {
        id: 'dlp-1',
        lane: 'ops',
        label: '1. KYC / BI Payload',
        component: 'FinCore KYC & BI Portal',
        detail: 'Submits customer PII or accidental AWS secret key.'
      },
      {
        id: 'dlp-2',
        lane: 'edge',
        label: '2. GCP Cloud DLP',
        component: 'inspect + deidentify',
        detail: 'Blocks raw secrets (403); replaces PII with deterministic tok_*.'
      },
      {
        id: 'dlp-3',
        lane: 'engine',
        label: '3. BYOK Envelope',
        component: 'AES-GCM DEK + Tenant KEK',
        detail: 'Wraps per-record DEK with isolated tenant-apac-01 / emea-99 KEK.'
      },
      {
        id: 'dlp-4',
        lane: 'sec',
        label: '4. Surgical Shred',
        component: '410 Gone (Single Tenant)',
        detail: 'Destroying APAC KEK renders APAC ciphertext unreadable (410) only.'
      }
    ]
  },
  {
    id: 'sigma-tines-soar',
    number: 9,
    title: 'Live Sigma SIEM Detection & Tines SOAR Containment',
    shortLabel: 'Sigma & Tines SOAR',
    legacySlug: 'secops-soar',
    workbenchId: 'sase-data-secops',
    persona: 'Amina Diallo (SOC Analyst) · External Threat Actor',
    threatVector: 'Credential stuffing & impossible-travel ASN burst masked inside baseline traffic',
    controlPlane: 'Sigma Detection Engine + Real Tines Free SOAR (HMAC-SHA256 Callback)',
    brokenByDefault: 'Suspicious ASN traffic succeeds until Sigma + Tines SOAR executes containment.',
    denyProof: {
      code: '403 WAF_ASN_BLOCKED / 401 CAEP_LOGOUT',
      summary: 'Sigma fires Tines webhook; HMAC-signed callback revokes session & blocks attacker ASN',
      snippet:
        'Sigma Match: credential_stuffing_burst (ASN 49981)\nTines Story Callback (HMAC-SHA256 verified):\n-> 401 CAEP_SESSION_REVOKED + 403 WAF_ASN_BLOCKED'
    },
    allowProof: {
      code: '200 OK · Tokyo Corporate Continuity',
      summary: 'Legitimate Tokyo corporate user session continues uninterrupted during ASN block',
      snippet:
        'Session: tokyo-corp-user (ASN 2516)\n-> 200 OK (Zero Collateral Outage)'
    },
    architectureFlow: [
      {
        id: 'soar-1',
        lane: 'ops',
        label: '1. Mixed Traffic',
        component: 'Tokyo Corp vs. Threat Actor',
        detail: 'Concurrent baseline traffic and credential-stuffing burst hit edge.'
      },
      {
        id: 'soar-2',
        lane: 'edge',
        label: '2. Sigma Engine',
        component: 'Real-Time Rule Matcher',
        detail: 'Correlates impossible travel, canary access & burst telemetry.'
      },
      {
        id: 'soar-3',
        lane: 'engine',
        label: '3. Tines Free SOAR',
        component: 'Live SaaS SOAR Story',
        detail: 'Receives webhook & dispatches HMAC-SHA256 signed containment.'
      },
      {
        id: 'soar-4',
        lane: 'sec',
        label: '4. Surgical Action',
        component: 'CAEP Logout + WAF Block',
        detail: 'Blocks attacker ASN (403) while keeping Tokyo corp at 200 OK.'
      }
    ]
  }
];
