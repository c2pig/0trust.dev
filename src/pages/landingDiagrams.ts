import type { WorkbenchId } from '../contracts/workbenchCatalog';

export interface DiagramNode {
  name: string;
  detail: string;
  external?: boolean;
}

export interface DiagramColumn {
  label: string;
  nodes: DiagramNode[];
}

export interface Diagram {
  summary: string;
  columns: DiagramColumn[];
}

const n = (name: string, detail = '', external = false): DiagramNode => ({ name, detail, external });

const edge = (screen: string): DiagramColumn => ({
  label: 'Browser and edge',
  nodes: [n(screen, 'Pages web app'), n('Cloudflare Access', 'Okta and Entra sign-in'), n('Router worker', 'lease, identity headers')]
});

export const WORKBENCH_DIAGRAMS: Record<WorkbenchId, Diagram> = {
  'agentic-ai': {
    summary:
      'The assistant calls tools only through the MCP gateway, which checks policy and a signed token before the ERP tool runs.',
    columns: [
      edge('Task screen and control plane'),
      { label: 'Application', nodes: [n('AI gateway', 'Cloudflare, prompt screening'), n('MCP gateway', 'Cloud Run, Rego policy'), n('ERP tool server', 'Cloud Run, IAM-locked')] },
      { label: 'Cloud services', nodes: [n('Vertex AI Gemini', 'model and Model Armor', true), n('Cloud KMS', 'signs delegation tokens'), n('Firestore', 'sessions and tool registry')] },
      { label: 'Records', nodes: [n('Signed session events', 'revocations'), n('Grafana Cloud', 'traces', true)] }
    ]
  },
  'workforce-identity': {
    summary:
      'Access is granted by a broker for 15 minutes, and every protected call checks that the session is still valid.',
    columns: [
      edge('ERP and SRE screens, identity console'),
      { label: 'Application', nodes: [n('Directory and separation of duties', 'Cloud Run, Rego rules'), n('15-minute access broker', 'Cloud Run'), n('FinCore ERP', 'Cloud Run, IAM-locked')] },
      { label: 'Cloud services', nodes: [n('Cloud KMS', 'signs access tokens and revoke events'), n('Cloudflare R2', 'locked backups', true), n('Firestore', 'sessions, quorum state')] },
      { label: 'Records', nodes: [n('Audit log', 'approvals, revocations'), n('Grafana Cloud', 'traces', true)] }
    ]
  },
  'agent-federated-identity': {
    summary:
      'The agent runs on Google Agent Engine. Every action goes through a token broker, a policy gateway and, for risky steps, a human approval.',
    columns: [
      edge('Procurement desk and agent control plane'),
      { label: 'Application', nodes: [n('Agent runtime', 'Vertex AI Agent Engine', true), n('Token broker and gateway', 'Cloud Run'), n('Approval service', 'Cloud Run')] },
      { label: 'Targets and services', nodes: [n('ServiceNow', 'workflow', true), n('Oracle ERP clone', 'source of truth'), n('Cloud KMS', 'three signing keys')] },
      { label: 'Records', nodes: [n('Signed ledger', 'hash-chained'), n('Evidence export', 'ISO 27001, SOX'), n('Grafana Cloud', 'traces', true)] }
    ]
  },
  'devsecops-supply-chain': {
    summary:
      'Pull requests are scanned and judged by a policy gate. A separate collector compares live cloud posture with the baseline.',
    columns: [
      edge('PR runner and cloud console'),
      { label: 'Application', nodes: [n('Scanner pipeline', 'Cloud Run, emulated findings'), n('Admission gate', 'Rego compiled to WASM'), n('Posture collector and compliance gate', 'Cloud Run')] },
      { label: 'Cloud services', nodes: [n('Cloud KMS', 'signs attestations'), n('Sigstore Rekor', 'optional public log', true), n('Firestore', 'admission log, posture history')] },
      { label: 'Records', nodes: [n('Signed attestations'), n('Evidence digest', 'control mapping'), n('Grafana Cloud', 'traces', true)] }
    ]
  },
  'sase-data-secops': {
    summary:
      'Device posture and DNS rules guard a private origin. Data is inspected and encrypted per tenant, and alerts trigger an automated playbook.',
    columns: [
      edge('Employee desktop, data portal, SOC console'),
      { label: 'Application', nodes: [n('Posture gate and DNS sinkhole', 'Cloud Run'), n('Private origin', 'no public ingress'), n('Detection engine', 'Sigma rules')] },
      { label: 'Cloud services', nodes: [n('Cloud DLP', 'inspect and tokenise'), n('Cloud KMS', 'per-tenant keys'), n('Tines SOAR', 'webhook playbook', true)] },
      { label: 'Records', nodes: [n('Incident log', 'append-only'), n('Grafana Cloud', 'traces', true)] }
    ]
  }
};

export const PLATFORM_DIAGRAM: Diagram = {
  summary:
    'Every workbench uses the same protected front door. Each has its own web app and API, and they share signing keys, session state and telemetry.',
  columns: [
    { label: 'Browser and edge', nodes: [n('Public site', 'Cloudflare Pages'), n('Cloudflare Access', 'Okta and Entra sign-in'), n('Router worker', 'lease, identity headers')] },
    { label: 'Workbenches', nodes: [n('Five web apps', 'Cloudflare Pages'), n('Five APIs', 'Cloud Run, scale to zero')] },
    { label: 'Cloud services', nodes: [n('Cloud KMS', 'signing keys'), n('Firestore', 'session state, 1 hour'), n('Cloud DLP and Vertex AI', 'where used', true)] },
    { label: 'Records', nodes: [n('Signed evidence', 'ledgers and attestations'), n('Grafana Cloud', 'traces', true)] }
  ]
};
