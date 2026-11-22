export type LabArchetype = 'A' | 'B' | 'C' | 'D' | 'A+C' | 'B+C';

export interface LabSeatDescriptor {
  id: string;
  persona: string;
  roleLabel: string;
  appLabel: string;
}

export interface LabManifest {
  id: 'workforce-journey' | 'agentic-transaction' | 'data-byok' | 'resilience-tabletop';
  title: string;
  domainLabel: string;
  description: string;
  repo: `c2pig/0trust-lab-${string}`;
  routePath: `/${string}`;
  standaloneUrl: string;
  localDevPort: number;
  archetype: LabArchetype;
  seats: LabSeatDescriptor[];
  apiEndpoints: string[];
  kvPrefixes: string[];
  infraDependencies: string[];
  diagrams: {
    localArchitectureMd: string;
    topdownSvg?: string;
    zoominSvg: string;
  };
}

export const LIVE_LAB_MANIFESTS: Record<LabManifest['id'], LabManifest> = {
  'workforce-journey': {
    id: 'workforce-journey',
    title: 'Workforce Identity Lifecycle',
    domainLabel: 'Workforce Identity',
    description:
      'Test SCIM 2.0 Joiner/SoD rules, mint a 15-minute JIT token, and prove instant Universal Logout (CAEP) revocation.',
    repo: 'c2pig/0trust-lab-workforce-journey',
    routePath: '/workforce-journey',
    standaloneUrl: 'https://workforce-journey.lab.0trust.dev',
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
      '/api/workforce-journey/entra/callback'
    ],
    kvPrefixes: ['lab1:dir:', 'lab1:jit-req:', 'lab1:revoked:'],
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
    title: 'Controlled AI Financial Actions',
    domainLabel: 'Agentic AI & ERP',
    description:
      'Let AI assistants help review high-value customer orders while ensuring they never bypass spending limits or human approval.',
    repo: 'c2pig/0trust-lab-agentic-transaction',
    routePath: '/agentic-transaction',
    standaloneUrl: 'https://agentic-transaction.lab.0trust.dev',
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
      '/api/state'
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
    title: 'Data Classification, Masking & BYOK Crypto-Shredding',
    domainLabel: 'Data & Cryptography',
    description:
      'Tokenize PII/PCI at the edge, encrypt with real browser WebCrypto envelope keys, and prove irreversible tenant key revocation.',
    repo: 'c2pig/0trust-lab-data-byok',
    routePath: '/data-byok',
    standaloneUrl: 'https://data-byok.lab.0trust.dev',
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
    title: 'Chaos & Cyber Resilience Tabletop Simulator',
    domainLabel: 'Cyber Resilience',
    description:
      'Simulate ransomware and primary IdP outages with immutable R2 Object Lock, 2-of-2 break-glass quorum, and live RTO/RPO scoring.',
    repo: 'c2pig/0trust-lab-resilience-tabletop',
    routePath: '/resilience-tabletop',
    standaloneUrl: 'https://resilience-tabletop.lab.0trust.dev',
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
    apiEndpoints: ['/api/resilience/probe-delete'],
    kvPrefixes: ['lab9:resilience:'],
    infraDependencies: [
      'managed-infrastructure/modules/cloudflare-pages-lab',
      'Cloudflare R2 Object Lock (COMPLIANCE)'
    ],
    diagrams: {
      localArchitectureMd: 'docs/ARCHITECTURE.md',
      zoominSvg: 'docs/diagrams/resilience_tabletop_architecture.svg'
    }
  }
};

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
