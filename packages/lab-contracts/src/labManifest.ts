export type LabArchetype = 'A' | 'B' | 'C' | 'D' | 'A+C' | 'B+C';

export type LabTrack = 'security-governance' | 'secops-ciso';

export interface LabSeatDescriptor {
  id: string;
  persona: string;
  roleLabel: string;
  appLabel: string;
}

export interface LabManifest {
  id:
    | 'workforce-journey'
    | 'agentic-transaction'
    | 'data-byok'
    | 'resilience-tabletop'
    | 'secops-resilience'
    | 'devsecops-gatekeeper'
    | 'sase-tunnel'
    | 'secops-soar'
    | 'grc-compliance';
  hallTrack: LabTrack;
  primarySecuritySeatId: string;
  title: string;
  domainLabel: string;
  description: string;
  repo: `c2pig/0trust-lab-${string}`;
  routePath: `/${string}`;
  apiPrefix: `/api/${string}`;
  standaloneUrl: string;
  localDevPort: number;
  archetype: LabArchetype;
  seats: LabSeatDescriptor[];
  apiEndpoints: string[];
  kvPrefixes: string[];
  infraDependencies: string[];
  visibility?: 'public' | 'private';
  diagrams: {
    localArchitectureMd: string;
    topdownSvg?: string;
    zoominSvg: string;
  };
}

export const LIVE_LAB_MANIFESTS: Record<LabManifest['id'], LabManifest> = {
  'workforce-journey': {
    id: 'workforce-journey',
    hallTrack: 'security-governance',
    primarySecuritySeatId: 'priya-secops',
    title: 'Workforce Identity Lifecycle',
    domainLabel: 'Workforce Identity',
    description:
      'Test SCIM 2.0 Joiner/SoD rules, mint a 15-minute JIT token, and prove instant Universal Logout (CAEP) revocation.',
    repo: 'c2pig/0trust-lab-workforce-journey',
    routePath: '/workforce-journey',
    apiPrefix: '/api/workforce-journey',
    standaloneUrl: 'https://old-lab.0trust.dev/workforce-journey',
    localDevPort: 5174,
    archetype: 'A',
    seats: [
      {
        id: 'maya-ops',
        persona: 'Maya Lin',
        roleLabel: 'Finance Ops',
        appLabel: 'FinCore Treasury ERP + Access Hub'
      },
      {
        id: 'marcus-mgr',
        persona: 'Marcus Chen',
        roleLabel: 'Finance Manager',
        appLabel: 'AccessGuard Approval Inbox'
      },
      {
        id: 'priya-secops',
        persona: 'Priya Nair',
        roleLabel: 'SecOps',
        appLabel: 'Identity Threat Console'
      }
    ],
    apiEndpoints: [
      '/api/workforce-journey/config',
      '/api/workforce-journey/login-provision',
      '/api/workforce-journey/jit-submit',
      '/api/workforce-journey/jit-decision',
      '/api/workforce-journey/request-jit',
      '/api/workforce-journey/protected-call',
      '/api/workforce-journey/logout',
      '/api/workforce-journey/entra/login',
      '/api/workforce-journey/entra/callback',
      '/api/workforce-journey/entra/session',
      '/api/workforce-journey/pam/requests',
      '/api/workforce-journey/pam/requests/:id/approve',
      '/api/workforce-journey/pam/requests/:id/deny',
      '/api/workforce-journey/pam/requests/:id/revoke',
      '/api/workforce-journey/pam/cron/expire'
    ],
    kvPrefixes: ['lab1:dir:', 'lab1:jit-req:', 'lab1:pam:', 'lab1:revoked:'],
    infraDependencies: [
      'managed-infrastructure/modules/cloudflare-pages-lab',
      'managed-infrastructure/modules/entra-external-ciam'
    ],
    diagrams: {
      localArchitectureMd: 'docs/ARCHITECTURE.md',
      topdownSvg: 'docs/diagrams/workforce_journey_blueprint_topdown.svg',
      zoominSvg: 'docs/diagrams/workforce_journey_platform_capability_zoomin.svg'
    }
  },
  'agentic-transaction': {
    id: 'agentic-transaction',
    hallTrack: 'security-governance',
    primarySecuritySeatId: 'ai-sec',
    title: 'Controlled AI Financial Actions',
    domainLabel: 'Agentic AI & ERP',
    description:
      'Let AI assistants help review high-value customer orders while ensuring they never bypass spending limits or human approval.',
    repo: 'c2pig/0trust-lab-agentic-transaction',
    routePath: '/agentic-transaction',
    apiPrefix: '/api/agentic-transaction',
    standaloneUrl: 'https://old-lab.0trust.dev/agentic-transaction',
    localDevPort: 5175,
    archetype: 'A+C',
    seats: [
      {
        id: 'sales-ops',
        persona: 'Sarah Chen',
        roleLabel: 'Sales Ops',
        appLabel: 'CRM + AI Copilot'
      },
      {
        id: 'ai-sec',
        persona: 'Marcus Thorne',
        roleLabel: 'AI Sec',
        appLabel: 'MCP Policy Console + POE Gate'
      },
      {
        id: 'finance-mgr',
        persona: 'Elena Vance',
        roleLabel: 'Finance Manager',
        appLabel: 'ServiceNow HITL Approval Queue'
      }
    ],
    apiEndpoints: [
      '/api/agentic-transaction/exchange',
      '/api/agentic-transaction/execute',
      '/api/agentic-transaction/approve',
      '/api/agentic-transaction/state'
    ],
    kvPrefixes: ['lab2:agentic:', 'lab2:cap:', 'playground:v1:'],
    infraDependencies: [
      'managed-infrastructure/modules/cloudflare-pages-lab',
      'managed-infrastructure/modules/aws-gcp-oidc-trust'
    ],
    diagrams: {
      localArchitectureMd: 'docs/ARCHITECTURE.md',
      zoominSvg: 'docs/diagrams/agentic_transaction_architecture.svg'
    }
  },
  'data-byok': {
    id: 'data-byok',
    hallTrack: 'security-governance',
    primarySecuritySeatId: 'dpo-kms',
    title: 'Data Classification, Masking & BYOK Crypto-Shredding',
    domainLabel: 'Data & Cryptography',
    description:
      'Tokenize PII/PCI at the edge, encrypt with real browser WebCrypto envelope keys, and prove irreversible tenant key revocation.',
    repo: 'c2pig/0trust-lab-data-byok',
    routePath: '/data-byok',
    apiPrefix: '/api/data-byok',
    standaloneUrl: 'https://old-lab.0trust.dev/data-byok',
    localDevPort: 5176,
    archetype: 'A',
    seats: [
      {
        id: 'customer-kyc',
        persona: 'Mei-Ling Tan',
        roleLabel: 'Customer · KYC & Privacy',
        appLabel: 'FinCore KYC & Privacy Center'
      },
      {
        id: 'ai-analyst',
        persona: 'Devon Park',
        roleLabel: 'Data/AI Analyst · BI/LLM',
        appLabel: 'BI & LLM Risk Workbench'
      },
      {
        id: 'dpo-kms',
        persona: 'Elena Rostova',
        roleLabel: 'DPO · KMS Console',
        appLabel: 'BYOK Key Management & Shredder'
      }
    ],
    apiEndpoints: ['/api/data-byok/tokenize'],
    kvPrefixes: ['lab7:byok:'],
    infraDependencies: ['managed-infrastructure/modules/cloudflare-pages-lab'],
    diagrams: {
      localArchitectureMd: 'docs/ARCHITECTURE.md',
      zoominSvg: 'docs/diagrams/data_byok_architecture.svg'
    }
  },
  'resilience-tabletop': {
    id: 'resilience-tabletop',
    hallTrack: 'secops-ciso',
    primarySecuritySeatId: 'ciso-cosigner',
    title: 'Chaos & Cyber Resilience Tabletop Simulator',
    domainLabel: 'Cyber Resilience',
    description:
      'Simulate ransomware and primary IdP outages with immutable R2 Object Lock, 2-of-2 break-glass quorum, and live RTO/RPO scoring.',
    repo: 'c2pig/0trust-lab-resilience-tabletop',
    routePath: '/resilience-tabletop',
    apiPrefix: '/api/resilience-tabletop',
    standaloneUrl: 'https://old-lab.0trust.dev/resilience-tabletop',
    localDevPort: 5177,
    archetype: 'B',
    seats: [
      {
        id: 'sre-war-room',
        persona: 'Alex Rivera',
        roleLabel: 'SRE · Failover War Room',
        appLabel: 'Chaos & Recovery War Room'
      },
      {
        id: 'ciso-cosigner',
        persona: 'Morgan Vance',
        roleLabel: 'CISO · Out-of-Band FIDO2 Co-Signer',
        appLabel: '2-of-2 Break-Glass Hardware Vault'
      }
    ],
    apiEndpoints: ['/api/resilience-tabletop/probe-delete'],
    kvPrefixes: ['lab9:resilience:'],
    infraDependencies: [
      'managed-infrastructure/modules/cloudflare-pages-lab',
      'Cloudflare R2 Object Lock (COMPLIANCE)'
    ],
    diagrams: {
      localArchitectureMd: 'docs/ARCHITECTURE.md',
      zoominSvg: 'docs/diagrams/resilience_tabletop_architecture.svg'
    }
  },
  'secops-resilience': {
    id: 'secops-resilience',
    hallTrack: 'secops-ciso',
    primarySecuritySeatId: 'soc-commander',
    title: 'AI Supply Chain & Runtime Kill Switch',
    domainLabel: 'AI SecOps & Kill Switch',
    description:
      'Enforce CycloneDX AI-BOM prompt/model hash pinning, detect CUST-CANARY-999 exfiltration, and execute a 3-Tier Agentic Kill Switch with CISO dual-custody.',
    repo: 'c2pig/0trust-lab-secops-resilience',
    routePath: '/secops-resilience',
    apiPrefix: '/api/secops-resilience',
    standaloneUrl: 'https://old-lab.0trust.dev/secops-resilience',
    localDevPort: 5178,
    archetype: 'B+C',
    seats: [
      {
        id: 'mlsecops',
        persona: 'Kieran Patel',
        roleLabel: 'MLSecOps · CI/CD & AI-BOM Gate',
        appLabel: 'Supply-Chain Admission Console'
      },
      {
        id: 'soc-commander',
        persona: 'Nadia Morales',
        roleLabel: 'SOC Lead · Runtime War Room',
        appLabel: 'Canary & Kill-Switchboard'
      },
      {
        id: 'ciso-cosigner',
        persona: 'Morgan Vance',
        roleLabel: 'CISO · Dual-Custody Co-Signer',
        appLabel: 'Tier-3 Break-Glass Vault'
      }
    ],
    apiEndpoints: [
      '/api/secops-resilience/prs',
      '/api/secops-resilience/verify-bom',
      '/api/secops-resilience/canary-probe',
      '/api/secops-resilience/kill-switch'
    ],
    kvPrefixes: ['lab3:secops:'],
    infraDependencies: [
      'managed-infrastructure/modules/cloudflare-pages-lab',
      'Sigstore Cosign + CycloneDX AI-BOM',
      'AWS IAM Deny * Runtime Quarantine'
    ],
    diagrams: {
      localArchitectureMd: 'docs/ARCHITECTURE.md',
      zoominSvg: 'docs/diagrams/secops_resilience_architecture.svg'
    }
  },
  'devsecops-gatekeeper': {
    id: 'devsecops-gatekeeper',
    hallTrack: 'security-governance',
    primarySecuritySeatId: 'appsec-gate',
    title: 'DevSecOps & Supply-Chain Gatekeeper',
    domainLabel: 'DevSecOps & Supply Chain',
    description:
      'Diagnose poisoned pull requests across Syft SBOM, Gitleaks, Checkov, and unpinned GitHub Actions, then patch OPA/Rego admission policies and achieve keyless Cosign OIDC attestation.',
    repo: 'c2pig/0trust-lab-devsecops-gatekeeper',
    routePath: '/devsecops-gatekeeper',
    apiPrefix: '/api/devsecops-gatekeeper',
    standaloneUrl: 'https://old-lab.0trust.dev/devsecops-gatekeeper',
    localDevPort: 5179,
    archetype: 'C',
    seats: [
      {
        id: 'developer',
        persona: 'Jordan Lee',
        roleLabel: 'Release Engineer · GitHub PR Author',
        appLabel: 'Pull Request & CI Runner'
      },
      {
        id: 'appsec-gate',
        persona: 'Sora Takahashi',
        roleLabel: 'AppSec Gatekeeper · Policy-as-Code',
        appLabel: 'Syft/Cosign & OPA/Rego Workbench'
      }
    ],
    apiEndpoints: ['/api/devsecops-gatekeeper/evaluate-pr'],
    kvPrefixes: ['lab4:devsecops:'],
    infraDependencies: [
      'managed-infrastructure/modules/cloudflare-pages-lab',
      'Sigstore Cosign OIDC (ECDSA P-256)',
      'OPA/Rego WASM Policy Gate'
    ],
    diagrams: {
      localArchitectureMd: 'docs/ARCHITECTURE.md',
      zoominSvg: 'docs/diagrams/devsecops_gatekeeper_architecture.svg'
    }
  },
  'sase-tunnel': {
    id: 'sase-tunnel',
    hallTrack: 'secops-ciso',
    primarySecuritySeatId: 'net-admin',
    title: 'SASE & Browser-to-Origin Tunnel',
    domainLabel: 'SASE & Tunnel',
    description:
      'Enforce Cloudflare Access device posture, outbound-only cloudflared tunnels with zero public ingress, and Gateway DNS Shadow-AI egress filtering.',
    repo: 'c2pig/0trust-lab-sase-tunnel',
    routePath: '/sase-tunnel',
    apiPrefix: '/api/sase-tunnel',
    standaloneUrl: 'https://old-lab.0trust.dev/sase-tunnel',
    localDevPort: 5180,
    archetype: 'C',
    seats: [
      {
        id: 'remote-employee',
        persona: 'Samira Al-Mansoor',
        roleLabel: 'Remote Staff · Endpoint Client',
        appLabel: 'Browser & WARP Posture Simulator'
      },
      {
        id: 'net-admin',
        persona: 'Carlos Mendez',
        roleLabel: 'Network Sec · Cloudflare One Admin',
        appLabel: 'Access, Tunnel & Gateway DNS Console'
      }
    ],
    apiEndpoints: ['/api/sase-tunnel/evaluate-access', '/api/sase-tunnel/dns-resolve'],
    kvPrefixes: ['lab5:sase:'],
    infraDependencies: [
      'managed-infrastructure/modules/cloudflare-pages-lab',
      'Cloudflare Access & Gateway DNS',
      'cloudflared Outbound-Only Tunnel'
    ],
    diagrams: {
      localArchitectureMd: 'docs/ARCHITECTURE.md',
      zoominSvg: 'docs/diagrams/sase_tunnel_architecture.svg'
    }
  },
  'secops-soar': {
    id: 'secops-soar',
    hallTrack: 'secops-ciso',
    primarySecuritySeatId: 'soc-analyst',
    title: 'Live SecOps Detection & Automated SOAR',
    domainLabel: 'SecOps & SOAR',
    description:
      'Inject live attack telemetry, match Sigma detection rules in real time, and execute automated SOAR containment (CAEP Universal Logout, WAF IP/ASN Block, Agent Kill Switch) with deterministic MTTD/MTTR timelines.',
    repo: 'c2pig/0trust-lab-secops-soar',
    routePath: '/secops-soar',
    apiPrefix: '/api/secops-soar',
    standaloneUrl: 'https://old-lab.0trust.dev/secops-soar',
    localDevPort: 5181,
    archetype: 'B',
    seats: [
      {
        id: 'compromised-user',
        persona: 'Tyler Brooks',
        roleLabel: 'Target Identity · Compromised Session',
        appLabel: 'Workforce Session & Cloud App'
      },
      {
        id: 'soc-analyst',
        persona: 'Amina Diallo',
        roleLabel: 'SOC Tier 2 · Detection & SOAR',
        appLabel: 'SIEM Queue & SOAR Playbook Engine'
      }
    ],
    apiEndpoints: ['/api/secops-soar/ingest', '/api/secops-soar/contain'],
    kvPrefixes: ['lab6:soar:'],
    infraDependencies: [
      'managed-infrastructure/modules/cloudflare-pages-lab',
      'Cloudflare STATE_KV (lab6:soar:* 1h TTL)'
    ],
    diagrams: {
      localArchitectureMd: 'docs/ARCHITECTURE.md',
      zoominSvg: 'docs/diagrams/secops_soar_architecture.svg'
    }
  },
  'grc-compliance': {
    id: 'grc-compliance',
    hallTrack: 'security-governance',
    primarySecuritySeatId: 'auditor',
    title: 'Continuous Compliance & BNM RMiT / ISO 27001 Mapper',
    domainLabel: 'GRC & Continuous Compliance',
    description:
      'Inject live multi-cloud configuration drift, observe cross-framework impact across BNM RMiT, ISO/IEC 27001:2022, and NIST CSF 2.0, and enforce fail-closed evidence verification.',
    repo: 'c2pig/0trust-lab-grc-compliance',
    routePath: '/grc-compliance',
    apiPrefix: '/api/grc-compliance',
    standaloneUrl: 'https://old-lab.0trust.dev/grc-compliance',
    localDevPort: 5182,
    archetype: 'D',
    seats: [
      {
        id: 'cloud-engineer',
        persona: 'Rohan Verma',
        roleLabel: 'Cloud Engineer · Posture & Drift',
        appLabel: 'Multi-Cloud Posture & Drift Injector'
      },
      {
        id: 'auditor',
        persona: 'Claire Dubois',
        roleLabel: 'GRC Auditor · Evidence Reviewer',
        appLabel: 'Regulatory Control & Evidence Workbench'
      }
    ],
    apiEndpoints: ['/api/grc-compliance/posture', '/api/grc-compliance/verify'],
    kvPrefixes: ['lab8:grc:'],
    infraDependencies: [
      'managed-infrastructure/modules/cloudflare-pages-lab',
      'Cloudflare Pages Functions + STATE_KV (1h TTL)'
    ],
    diagrams: {
      localArchitectureMd: 'docs/ARCHITECTURE.md',
      zoominSvg: 'docs/diagrams/grc_compliance_architecture.svg'
    }
  }
};

export type LabId = LabManifest['id'];

export function isLabPublic(manifest: Pick<LabManifest, 'visibility'>): boolean {
  return manifest.visibility !== 'private';
}

export function getLabManifest(id: LabId): LabManifest {
  return LIVE_LAB_MANIFESTS[id];
}

export function getPublicLabManifests(): LabManifest[] {
  return Object.values(LIVE_LAB_MANIFESTS).filter((m) => isLabPublic(m));
}

export function resolveLabTargetUrl(manifest: LabManifest): string {
  if (typeof window === 'undefined') {
    return manifest.standaloneUrl;
  }
  const host = window.location.hostname;
  if (host === 'localhost' || host === '127.0.0.1') {
    return `http://${host}:${manifest.localDevPort}${manifest.routePath}`;
  }
  return manifest.standaloneUrl;
}
