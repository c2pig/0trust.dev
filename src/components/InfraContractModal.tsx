import React, { useState } from 'react';
import { TERRAFORM_CONTRACT_SNIPPETS } from '../contracts/ecosystemContracts';

export interface InfraContractModalProps {
  isOpen: boolean;
  onClose: () => void;
  lastResetUtc: string;
  nextResetUtc: string;
  onTriggerWeeklyReset: () => void;
}

type ContractTabId = 'oidc-trust' | 'export-env' | 'weekly-reset' | 'cost-guardrails';

interface ContractTabSpec {
  id: ContractTabId;
  label: string;
  filePath: string;
  layerBadge: string;
  summary: string;
  code: string;
}

const DEFAULT_SNIPPETS: Record<ContractTabId, string> = {
  'oidc-trust': `# Layer 0: managed-infrastructure/modules/aws-gcp-oidc-trust/main.tf
# Enforces cryptographic GCP Vertex AI -> AWS STS WebIdentity Federation (Zero static keys)

resource "aws_iam_openid_connect_provider" "gcp_oidc" {
  url             = "https://accounts.google.com"
  client_id_list  = [var.gcp_vertex_agent_service_account_unique_id]
  thumbprint_list = [var.google_oidc_root_ca_thumbprint]
}

resource "aws_iam_role" "agentcore_execution_role" {
  name                 = "\${var.environment}-agentcore-obo-execution-role"
  max_session_duration = 3600 # Strict 1-hour maximum STS TTL

  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Sid    = "AllowGcpVertexAgentServiceAccountOnly"
        Effect = "Allow"
        Principal = {
          Federated = aws_iam_openid_connect_provider.gcp_oidc.arn
        }
        Action = "sts:AssumeRoleWithWebIdentity"
        Condition = {
          StringEquals = {
            "accounts.google.com:aud" = var.gcp_vertex_agent_service_account_unique_id
            "accounts.google.com:sub" = var.gcp_vertex_agent_service_account_unique_id
          }
        }
      }
    ]
  })
}

output "aws_sts_assumed_role_arn" {
  description = "Exported to Layer 1/2 runtime contract via ./export-env.sh"
  value       = aws_iam_role.agentcore_execution_role.arn
}`,
  'export-env': `#!/usr/bin/env bash
# Layer 1 -> Layer 2 Contract Handshake: managed-infrastructure/scripts/export-env.sh
# Bridges Terraform outputs into deterministic JSON & .env contracts consumed by 0trust.dev

set -euo pipefail

STACK_DIR="\${1:-./stacks/cross-cloud-trust}"
OUT_ENV_FILE="../0trust.dev/.env.production.local"
OUT_JSON_CONTRACT="../0trust.dev/src/contracts/stack-inventory.json"

echo "[0trust-contract] Extracting Terraform state outputs from \${STACK_DIR}..."
TF_JSON=$(terraform -chdir="\${STACK_DIR}" output -json)

AWS_ROLE_ARN=$(echo "\${TF_JSON}" | jq -r '.aws_sts_assumed_role_arn.value')
GCP_SA_EMAIL=$(echo "\${TF_JSON}" | jq -r '.gcp_agent_service_account_email.value')
MCP_POLICY_SHA=$(sha256sum ../agent-governance/policies/tool-allowlist.json | awk '{print $1}')

cat > "\${OUT_ENV_FILE}" <<EOF
VITE_EXECUTION_CONTRACT_VERSION="2026.11-slsa3"
VITE_AWS_STS_ASSUMED_ROLE_ARN="\${AWS_ROLE_ARN}"
VITE_GCP_VERTEX_SA_EMAIL="\${GCP_SA_EMAIL}"
VITE_MCP_ALLOWLIST_SHA256="\${MCP_POLICY_SHA}"
VITE_SERVICENOW_CALLBACK_PATH="/api/x_ent_erp_ovl/v1/agent-callback"
EOF

echo "[0trust-contract] Synced immutable IaC runtime contract -> \${OUT_ENV_FILE}"`,
  'weekly-reset': `# .github/workflows/weekly-reset.yml
# Automated Stateful Hygiene: Restores canonical seed-state.json every Sunday at 00:00 UTC

name: Weekly Stateful Sandbox & D1 Reset
on:
  schedule:
    - cron: '0 0 * * 0' # Every Sunday at 00:00 UTC
  workflow_dispatch:
    inputs:
      reason:
        description: 'Manual or demo state reset reason'
        required: false
        default: 'MANUAL_DISPATCH'

permissions:
  id-token: write
  contents: read

jobs:
  restore-canonical-seed:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - name: Truncate Mutated Tables & Restore Canonical Seed (Cloudflare D1 / KV)
        env:
          RESET_WEBHOOK_SECRET: \${{ secrets.RESET_WEBHOOK_SECRET }}
        run: |
          curl -fsSL -X POST "https://0trust.dev/api/admin/reset" \\
            -H "Authorization: Bearer \${RESET_WEBHOOK_SECRET}" \\
            -H "Content-Type: application/json" \\
            -d @src/contracts/seed-state.json

      - name: Reconcile Synthetic IdP Personas (Sarah, Alex, Jordan)
        run: |
          echo "Restored ORD-1042 ($145,000) -> BLOCKED & reset SCIM/JIT grants to baseline."`,
  'cost-guardrails': `# Layer 1 & Edge Cost / Risk Circuit Breakers ($0.00 - $0.50/mo Enforced Ceiling)
# Prevents Denial-of-Wallet, Credential Leakage, and State Vandalism

resource "aws_lambda_function" "agentcore_erp_target" {
  function_name                  = "0trust-agentcore-erp-evaluator"
  runtime                        = "nodejs20.x"
  reserved_concurrent_executions = 2 # Hard concurrency cap against runaway loops
  timeout                        = 10
}

resource "aws_budgets_budget" "zero_trust_showcase_cap" {
  name              = "0trust-dev-monthly-hard-budget"
  budget_type       = "COST"
  limit_amount      = "5.00"
  limit_unit        = "USD"
  time_unit         = "MONTHLY"
}

# Edge KV Rate Limiter & Sandbox Fallback Invariant:
# 1. Public visitors default to Guided Sandbox Mode ($0.00 marginal compute/LLM cost)
# 2. Live Cloud Mode gated by Cloudflare Turnstile + global 100 calls/day KV counter
# 3. Strict enum/template inputs prevent stored XSS or prompt exfiltration in shared state`
};

function resolveSnippet(tabId: ContractTabId): string {
  const raw = TERRAFORM_CONTRACT_SNIPPETS as unknown;
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    const rec = raw as Record<string, unknown>;
    const keyMap: Record<ContractTabId, string[]> = {
      'oidc-trust': ['oidcTrustHcl', 'awsGcpOidcTrust', 'oidc_trust', 'oidcTrust'],
      'export-env': ['exportEnvScript', 'exportEnvSh', 'export_env', 'contractGenerator'],
      'weekly-reset': ['weeklyResetWorkflowYaml', 'weeklyResetWorkflow', 'weeklyResetYml', 'weekly_reset'],
      'cost-guardrails': ['cloudflarePlatformSpec', 'costGuardrailsHcl', 'costGuardrails', 'circuitBreakers']
    };
    for (const candidateKey of keyMap[tabId]) {
      const val = rec[candidateKey];
      if (typeof val === 'string' && val.trim().length > 0) {
        return val;
      }
      if (val && typeof val === 'object' && typeof (val as Record<string, unknown>).code === 'string') {
        return (val as Record<string, string>).code;
      }
    }
  }
  return DEFAULT_SNIPPETS[tabId];
}

export const InfraContractModal: React.FC<InfraContractModalProps> = ({
  isOpen,
  onClose,
  lastResetUtc,
  nextResetUtc,
  onTriggerWeeklyReset
}) => {
  const [activeTab, setActiveTab] = useState<ContractTabId>('oidc-trust');
  const [resetTriggeredNotice, setResetTriggeredNotice] = useState(false);

  if (!isOpen) {
    return null;
  }

  const tabs: ContractTabSpec[] = [
    {
      id: 'oidc-trust',
      label: '1. AWS ↔ GCP OIDC Trust HCL (modules/aws-gcp-oidc-trust)',
      filePath: 'managed-infrastructure/modules/aws-gcp-oidc-trust/main.tf',
      layerBadge: 'LAYER 0: PLATFORM IAC',
      summary:
        'Provisions the AWS IAM OIDC Identity Provider trusting Google Cloud accounts.google.com and locks sts:AssumeRoleWithWebIdentity to the exact GCP Vertex AI Agent Service Account subject and audience.',
      code: resolveSnippet('oidc-trust')
    },
    {
      id: 'export-env',
      label: '2. Contract Generator (export-env.sh)',
      filePath: 'managed-infrastructure/scripts/export-env.sh',
      layerBadge: 'LAYER 1 → 2 HANDSHAKE',
      summary:
        'Extracts live Terraform outputs (Role ARNs, OIDC issuers, SHA-256 policy digests) and emits deterministic runtime contracts (.env + stack-inventory.json) consumed by 0trust.dev.',
      code: resolveSnippet('export-env')
    },
    {
      id: 'weekly-reset',
      label: '3. Weekly Stateful Reset Pipeline (weekly-reset.yml)',
      filePath: '0trust.dev/.github/workflows/weekly-reset.yml',
      layerBadge: 'CRON: 0 0 * * 0 (SUN 00:00 UTC)',
      summary:
        'Because interactive visitors mutate ERP holds, SCIM lifecycle states, and audit trails, an automated Sunday 00:00 UTC workflow truncates mutated state and restores canonical seed-state.json.',
      code: resolveSnippet('weekly-reset')
    },
    {
      id: 'cost-guardrails',
      label: '4. Cost & Risk Guardrails ($0/mo Circuit Breakers)',
      filePath: '0trust.dev/infra/terraform/guardrails.tf',
      layerBadge: '$0.00/MO FREE-TIER CEILING',
      summary:
        'Combines deterministic WebCrypto sandbox execution ($0 marginal cost) with hard Edge KV daily rate limits (100 live calls/day), Lambda reserved concurrency caps, and strict enum inputs.',
      code: resolveSnippet('cost-guardrails')
    }
  ];

  const currentTab = tabs.find((t) => t.id === activeTab) ?? tabs[0];

  const handleSimulateCronReset = () => {
    onTriggerWeeklyReset();
    setResetTriggeredNotice(true);
    window.setTimeout(() => {
      setResetTriggeredNotice(false);
    }, 3500);
  };

  return (
    <div
      className="modal-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="infra-contract-modal-title"
    >
      <div
        className="modal-window"
        style={{ maxWidth: '940px' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <span className="badge badge-emerald">OPERATING MODEL &amp; IAC CONTRACT</span>
            <h2
              id="infra-contract-modal-title"
              style={{ fontSize: '16px', fontWeight: 600, color: 'var(--text-primary)' }}
            >
              App + Infrastructure Correlation &amp; Weekly Stateful Reset
            </h2>
          </div>
          <button type="button" className="btn btn-sm" onClick={onClose}>
            ✕ Close
          </button>
        </div>

        <div className="modal-body">
          {/* 3-Layer Operating Model Overview */}
          <div className="grid-3">
            <div className="surface-card" style={{ padding: '14px' }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                  <span className="badge badge-cyan">LAYER 0 &amp; 1</span>
                  <span className="mono" style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                    Terraform / HCL
                  </span>
                </div>
                <div style={{ fontWeight: 600, fontSize: '13px', marginBottom: '4px' }}>
                  Contract-Driven IaC Handshake
                </div>
                <p style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                  <code>managed-infrastructure</code> provisions OIDC trust &amp; cloud zones, then exports
                  immutable runtime contracts via <code>./export-env.sh</code> into <code>0trust.dev</code>.
                </p>
              </div>
            </div>

            <div className="surface-card" style={{ padding: '14px' }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                  <span className="badge badge-amber">CRON: 0 0 * * 0</span>
                  <span className="mono" style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                    Sunday 00:00 UTC
                  </span>
                </div>
                <div style={{ fontWeight: 600, fontSize: '13px', marginBottom: '4px' }}>
                  Weekly Stateful Reset Hygiene
                </div>
                <p style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                  Per-visitor sandbox isolation plus scheduled Sunday <code>00:00 UTC</code> reset restores{' '}
                  <code>seed-state.json</code> across ERP holds, SCIM users, and audit logs.
                </p>
              </div>
            </div>

            <div className="surface-card" style={{ padding: '14px' }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                  <span className="badge badge-emerald">$0.00 / MONTH</span>
                  <span className="mono" style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                    Free-Tier Stack
                  </span>
                </div>
                <div style={{ fontWeight: 600, fontSize: '13px', marginBottom: '4px' }}>
                  Zero-Cost &amp; Abuse Guardrails
                </div>
                <p style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                  Cloudflare Pages/D1 + native WebCrypto JWT signing + AWS STS ($0 forever) + KV circuit
                  breakers prevent Denial-of-Wallet spikes.
                </p>
              </div>
            </div>
          </div>

          {/* Live Reset Telemetry Bar */}
          <div
            className="surface-card"
            style={{
              padding: '12px 16px',
              backgroundColor: 'var(--bg-elevated)',
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '12px'
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                <span style={{ fontSize: '12.5px', fontWeight: 600 }}>
                  Stateful Reset Schedule (<code>cron: &apos;0 0 * * 0&apos;</code>)
                </span>
                <span className="badge">Last Reset: {lastResetUtc}</span>
                <span className="badge badge-cyan">Next Auto-Reset: {nextResetUtc}</span>
              </div>
              <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                Restores <code>ORD-1042 ($145,000)</code> to <code>BLOCKED</code>, clears mutated callback
                tokens, and resets synthetic IdP personas to baseline.
              </span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              {resetTriggeredNotice && (
                <span className="badge badge-emerald">
                  ✓ Canonical seed-state.json Restored
                </span>
              )}
              <button
                type="button"
                className="btn btn-emerald"
                onClick={handleSimulateCronReset}
              >
                Simulate Sunday 00:00 UTC Cron Reset Now
              </button>
            </div>
          </div>

          {/* Selectable Contract Inspection Tabs */}
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }} role="tablist">
            {tabs.map((tab) => {
              const isSelected = tab.id === activeTab;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  className={`btn btn-sm ${isSelected ? 'btn-primary' : ''}`}
                  onClick={() => setActiveTab(tab.id)}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Active Contract Code Inspector */}
          <div className="surface-card" style={{ padding: '16px', gap: '12px' }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '8px'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span className="badge badge-emerald">{currentTab.layerBadge}</span>
                <code style={{ fontSize: '12px', color: 'var(--text-primary)' }}>
                  {currentTab.filePath}
                </code>
              </div>
              <a
                href="https://github.com/c2pig/managed-infrastructure"
                target="_blank"
                rel="noopener noreferrer"
                style={{ fontSize: '12px' }}
              >
                Inspect in c2pig/managed-infrastructure ↗
              </a>
            </div>

            <p style={{ fontSize: '12.5px', color: 'var(--text-secondary)' }}>
              {currentTab.summary}
            </p>

            <pre className="code-block" style={{ maxHeight: '290px', overflowY: 'auto' }}>
              {currentTab.code}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
};
