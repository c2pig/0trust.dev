import React, { useState } from 'react';
import {
  AgentPersona,
  ErpExceptionRecord,
  ErpProcessStage,
  ErpRecordStatus,
  ExecutionMode,
  JourneyStage,
  PlaygroundState,
} from '../types';
import {
  executeStage1TokenExchange,
  executeStage2McpPolicy,
  executeStage3BedrockAudit,
  executeStage3HitlCallback,
  resetToCanonicalSeed,
  runFullEndToEndJourney,
} from '../engine/simulationEngine';
import {
  MCP_POLICY_CONTRACTS,
  TERRAFORM_CONTRACT_SNIPPETS,
} from '../contracts/ecosystemContracts';

export interface AgenticTransactionPageProps {
  state: PlaygroundState;
  onChangeState: (next: PlaygroundState) => void;
  onBackHome: () => void;
  onOpenInfraModal: () => void;
}

type RightPaneTab = 'sn_events' | 'sys_audit' | 'telemetry' | 'contracts';
type ErpFilterTab = 'ALL' | ErpProcessStage;

const JUSTIFICATION_TEMPLATES = [
  'Approved: Executive credit override verified against collateral',
  'Approved: Q4 strategic customer expansion — temporary 15% credit buffer authorized',
  'Denied: Exposure exceeds risk appetite; hold maintained pending wire settlement',
  'Denied: Past-due balance > 30 days requires CFO sign-off prior to release',
];

const ERP_PROCESS_TABS: { id: ErpFilterTab; label: string }[] = [
  { id: 'ALL', label: 'All Stages (6)' },
  { id: 'credit', label: 'Credit Exceptions (credit)' },
  { id: 'order', label: 'Order Holds (order)' },
  { id: 'fulfillment', label: 'Fulfillment (fulfillment)' },
  { id: 'invoice', label: 'Invoice (invoice)' },
  { id: 'cash', label: 'Cash (cash)' },
];

function getStatusBadgeClass(status: ErpRecordStatus): string {
  switch (status) {
    case 'BLOCKED':
      return 'badge badge-crimson';
    case 'PROCESSING':
      return 'badge badge-amber';
    case 'RELEASED':
      return 'badge badge-emerald';
  }
}

function getRiskBadgeClass(tier: ErpExceptionRecord['risk_tier']): string {
  switch (tier) {
    case 'HIGH':
      return 'badge badge-crimson';
    case 'MEDIUM':
      return 'badge badge-amber';
    case 'LOW':
      return 'badge badge-emerald';
  }
}

function formatUsd(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function AgenticTransactionPage({
  state,
  onChangeState,
  onBackHome,
  onOpenInfraModal,
}: AgenticTransactionPageProps) {
  const [erpFilter, setErpFilter] = useState<ErpFilterTab>('ALL');
  const [rightTab, setRightTab] = useState<RightPaneTab>('sn_events');
  const [callbackJustification, setCallbackJustification] = useState<string>(
    JUSTIFICATION_TEMPLATES[0]
  );
  const [useValidCallbackToken, setUseValidCallbackToken] = useState<boolean>(true);
  const [expandedTelemetryIds, setExpandedTelemetryIds] = useState<Record<string, boolean>>({});

  const selectedRecord: ErpExceptionRecord =
    state.erp_records.find((r) => r.order_id === state.selected_order_id) ||
    state.erp_records[0];

  const activeAwsRequestId =
    state.bedrock_sigv4_inspection?.aws_request_id ||
    selectedRecord?.aws_request_id ||
    '018d9c44-8f30-7b12-9a51-cf9811e04b21';

  const filteredErpRecords =
    erpFilter === 'ALL'
      ? state.erp_records
      : state.erp_records.filter((r) => r.process === erpFilter);

  const handleSelectStage = (stage: JourneyStage) => {
    onChangeState({
      ...state,
      active_stage: stage,
    });
  };

  const handlePersonaChange = (persona: AgentPersona) => {
    onChangeState({
      ...state,
      persona,
    });
  };

  const handleModeChange = (mode: ExecutionMode) => {
    onChangeState({
      ...state,
      mode,
    });
  };

  const handleSelectRecord = (record: ErpExceptionRecord) => {
    onChangeState({
      ...state,
      selected_order_id: record.order_id,
      active_erp_tab: record.process,
    });
  };

  const toggleTelemetryExpand = (id: string) => {
    setExpandedTelemetryIds((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const tokenBundle = state.token_bundle;
  const mcpResult = state.mcp_result;
  const sigv4 = state.bedrock_sigv4_inspection;

  return (
    <div className="mission-control">
      {/* 1. Top Value-Stream Pipeline Stepper Bar */}
      <div className="stepper-bar">
        <div className="stepper-stages">
          <button
            type="button"
            className="btn btn-sm"
            onClick={onBackHome}
            title="Return to 0trust.dev Value Stream Hub"
          >
            ← Hub
          </button>

          <button
            type="button"
            className="btn btn-emerald btn-sm"
            onClick={() => onChangeState(runFullEndToEndJourney(state))}
            title="Execute deterministic 3-stage autonomous agent transaction end-to-end"
          >
            ▶ Run Full 3-Stage Journey
          </button>

          <div
            role="button"
            tabIndex={0}
            className={`stage-pill ${state.active_stage === 1 ? 'active' : ''}`}
            onClick={() => handleSelectStage(1)}
            onKeyDown={(e) => e.key === 'Enter' && handleSelectStage(1)}
          >
            <span className="stage-number">1</span>
            <span>1. Okta ID-JAG &amp; GCP↔AWS OBO</span>
            <a
              href="https://github.com/c2pig/cross-cloud-agent-identity"
              target="_blank"
              rel="noreferrer"
              className="badge badge-cyan"
              onClick={(e) => e.stopPropagation()}
              title="Open c2pig/cross-cloud-agent-identity on GitHub"
            >
              cross-cloud-agent-identity ↗
            </a>
          </div>

          <div
            role="button"
            tabIndex={0}
            className={`stage-pill ${state.active_stage === 2 ? 'active' : ''}`}
            onClick={() => handleSelectStage(2)}
            onKeyDown={(e) => e.key === 'Enter' && handleSelectStage(2)}
          >
            <span className="stage-number">2</span>
            <span>2. MCP Policy Proxy</span>
            <a
              href="https://github.com/c2pig/agent-governance"
              target="_blank"
              rel="noreferrer"
              className="badge badge-cyan"
              onClick={(e) => e.stopPropagation()}
              title="Open c2pig/agent-governance on GitHub"
            >
              agent-governance ↗
            </a>
          </div>

          <div
            role="button"
            tabIndex={0}
            className={`stage-pill ${state.active_stage === 3 ? 'active' : ''}`}
            onClick={() => handleSelectStage(3)}
            onKeyDown={(e) => e.key === 'Enter' && handleSelectStage(3)}
          >
            <span className="stage-number">3</span>
            <span>3. ServiceNow Bedrock HITL</span>
            <a
              href="https://github.com/c2pig/now-erp-overlay-app"
              target="_blank"
              rel="noreferrer"
              className="badge badge-cyan"
              onClick={(e) => e.stopPropagation()}
              title="Open c2pig/now-erp-overlay-app on GitHub"
            >
              now-erp-overlay-app ↗
            </a>
          </div>
        </div>

        {/* Right side controls */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>Persona:</span>
            <select
              aria-label="Select Agent Persona"
              className="select-control"
              style={{ width: 'auto', padding: '5px 8px' }}
              value={state.persona}
              onChange={(e) => handlePersonaChange(e.target.value as AgentPersona)}
            >
              <option value="erp-operator">erp-operator (Sarah Chen)</option>
              <option value="support-agent">support-agent (Alex Rivera)</option>
            </select>
          </div>

          <div
            style={{
              display: 'inline-flex',
              border: '1px solid var(--border-subtle)',
              borderRadius: 'var(--radius-sm)',
              overflow: 'hidden',
            }}
          >
            <button
              type="button"
              className="btn btn-sm"
              style={{
                border: 'none',
                borderRadius: 0,
                backgroundColor:
                  state.mode === 'sandbox' ? 'var(--accent-primary-dim)' : 'var(--bg-canvas)',
                color: state.mode === 'sandbox' ? '#7dd3fc' : 'var(--text-secondary)',
              }}
              onClick={() => handleModeChange('sandbox')}
            >
              ⚡ Guided Sandbox ($0)
            </button>
            <button
              type="button"
              className="btn btn-sm"
              style={{
                border: 'none',
                borderLeft: '1px solid var(--border-subtle)',
                borderRadius: 0,
                backgroundColor:
                  state.mode === 'live-contract'
                    ? 'var(--accent-emerald-dim)'
                    : 'var(--bg-canvas)',
                color: state.mode === 'live-contract' ? '#6ee7b7' : 'var(--text-secondary)',
              }}
              onClick={() => {
                handleModeChange('live-contract');
                onOpenInfraModal();
              }}
            >
              ☁️ Live Contract Spec
            </button>
          </div>

          <button
            type="button"
            className="btn btn-sm"
            onClick={() => onChangeState(resetToCanonicalSeed('MANUAL_RESET'))}
            title="Reset state to deterministic canonical seed"
          >
            ↺ Reset State
          </button>
        </div>
      </div>

      {/* 3-Pane Workbench Grid */}
      <div className="workbench-grid">
        {/* 2. LEFT PANE — Scenario & Red-Team Attack Controller */}
        <aside className="pane">
          <div className="pane-header">
            <span>Scenario &amp; Red-Team Controller</span>
            <span className="badge badge-cyan">Interactive</span>
          </div>

          <div className="pane-body">
            {/* Active Context Summary Card */}
            <div
              className="surface-card"
              style={{ padding: '12px', gap: '8px', backgroundColor: 'var(--bg-elevated)' }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 600 }}>
                  ACTIVE SESSION CONTEXT
                </span>
                <span className="badge badge-emerald">{state.persona}</span>
              </div>

              <div style={{ fontSize: '12px', display: 'grid', gap: '4px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Active Order:</span>
                  <span className="mono" style={{ fontWeight: 600 }}>
                    {state.selected_order_id} ({formatUsd(selectedRecord?.amount_usd || 0)})
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Record Status:</span>
                  <span className={getStatusBadgeClass(selectedRecord?.current_status || 'BLOCKED')}>
                    {selectedRecord?.current_status}
                  </span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', marginTop: '4px' }}>
                  <span style={{ color: 'var(--text-secondary)', fontSize: '11px' }}>
                    correlation_id:
                  </span>
                  <code
                    className="mono"
                    style={{
                      fontSize: '11px',
                      color: '#7dd3fc',
                      backgroundColor: 'var(--bg-code)',
                      padding: '4px 6px',
                      borderRadius: '4px',
                      border: '1px solid var(--border-subtle)',
                    }}
                  >
                    {state.correlation_id}
                  </code>
                </div>
              </div>
            </div>

            {/* Stage 1 Controls */}
            <div className="surface-card" style={{ padding: '14px', gap: '10px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontWeight: 600, fontSize: '12.5px' }}>
                  Stage 1: Delegated Agent Identity
                </span>
                <span className="badge">RFC 8693 / 7523</span>
              </div>
              <p style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>
                Test zero-shared-secret token exchange across Auth0, Okta ID-JAG, GCP Vertex AI, and
                AWS STS.
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
                <button
                  type="button"
                  className="btn btn-sm"
                  style={{ justifyContent: 'flex-start', textAlign: 'left' }}
                  onClick={() => onChangeState(executeStage1TokenExchange(state, 'NONE'))}
                >
                  🟢 1A. Execute Valid ID-JAG + GCP→AWS OBO Exchange
                </button>
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  style={{ justifyContent: 'flex-start', textAlign: 'left' }}
                  onClick={() =>
                    onChangeState(executeStage1TokenExchange(state, 'RAW_JWT_FORWARD'))
                  }
                >
                  🔴 Attack: Forward Raw User Auth0 JWT to AWS
                </button>
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  style={{ justifyContent: 'flex-start', textAlign: 'left' }}
                  onClick={() =>
                    onChangeState(executeStage1TokenExchange(state, 'ID_JAG_WRONG_AUD'))
                  }
                >
                  🔴 Attack: Cross-App ID-JAG Wrong Audience Replay
                </button>
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  style={{ justifyContent: 'flex-start', textAlign: 'left' }}
                  onClick={() => onChangeState(executeStage1TokenExchange(state, 'SPOOF_GCP_SA'))}
                >
                  🔴 Attack: Spoof GCP Service Account Subject
                </button>
              </div>
            </div>

            {/* Stage 2 Controls */}
            <div className="surface-card" style={{ padding: '14px', gap: '10px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontWeight: 600, fontSize: '12.5px' }}>
                  Stage 2: MCP Policy Interceptor
                </span>
                <span className="badge">JSON-RPC 2.0</span>
              </div>
              <p style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>
                Evaluate MCP <code className="mono">tools/call</code> payloads against RBAC, DLP
                regex scanning, and $200 HITL thresholds.
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
                <button
                  type="button"
                  className="btn btn-sm"
                  style={{ justifyContent: 'flex-start', textAlign: 'left' }}
                  onClick={() => onChangeState(executeStage2McpPolicy(state, 'COMPLIANT_AUDIT'))}
                >
                  🟢 2A. Evaluate MCP tools/call (audit_and_release_credit_hold)
                </button>
                <button
                  type="button"
                  className="btn btn-sm"
                  style={{ justifyContent: 'flex-start', textAlign: 'left' }}
                  onClick={() => onChangeState(executeStage2McpPolicy(state, 'LOW_VALUE_AUTO'))}
                >
                  🟢 2B. Evaluate Low-Value Auto-Approved Call ($180 &lt;= $200)
                </button>
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  style={{ justifyContent: 'flex-start', textAlign: 'left' }}
                  onClick={() => onChangeState(executeStage2McpPolicy(state, 'RBAC_VIOLATION'))}
                >
                  🔴 Attack: Unauthorized Tool RBAC Violation (-32001)
                </button>
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  style={{ justifyContent: 'flex-start', textAlign: 'left' }}
                  onClick={() => onChangeState(executeStage2McpPolicy(state, 'DLP_SECRET_LEAK'))}
                >
                  🔴 Attack: Leak Bearer Token / SSN in Tool Args (-32002 DLP)
                </button>
              </div>
            </div>

            {/* Stage 3 Controls */}
            <div className="surface-card" style={{ padding: '14px', gap: '10px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontWeight: 600, fontSize: '12.5px' }}>
                  Stage 3: ServiceNow &amp; Bedrock HITL
                </span>
                <span className="badge">x_ent_erp_ovl</span>
              </div>
              <p style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>
                Invoke AWS Bedrock via SigV4 for order{' '}
                <code className="mono">{state.selected_order_id}</code> and test HITL callback
                enforcement.
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
                <button
                  type="button"
                  className="btn btn-sm"
                  style={{ justifyContent: 'flex-start', textAlign: 'left' }}
                  onClick={() =>
                    onChangeState(
                      executeStage3BedrockAudit(state, state.selected_order_id, false)
                    )
                  }
                >
                  🟢 3A. Click &apos;Run Agentic Audit&apos; (SigV4 Bedrock Call)
                </button>
                <button
                  type="button"
                  className="btn btn-amber btn-sm"
                  style={{ justifyContent: 'flex-start', textAlign: 'left' }}
                  onClick={() =>
                    onChangeState(
                      executeStage3BedrockAudit(state, state.selected_order_id, true)
                    )
                  }
                >
                  🟠 Fault: Simulate Bedrock Timeout / HTTP 504 Revert to BLOCKED
                </button>
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  style={{ justifyContent: 'flex-start', textAlign: 'left' }}
                  onClick={() =>
                    onChangeState(
                      executeStage3HitlCallback(
                        state,
                        state.selected_order_id,
                        'APPROVED',
                        'Attempted unauthorized release',
                        false
                      )
                    )
                  }
                >
                  🔴 Attack: Callback with Forged X-Agent-Callback-Token
                </button>
              </div>
            </div>
          </div>
        </aside>

        {/* 3. CENTER PANE — Interactive Domain Surface */}
        <main className="pane">
          <div className="pane-header">
            <span>
              {state.active_stage === 1 &&
                'Stage 1: Okta Cross-App ID-JAG & GCP↔AWS OBO Token Exchange Inspector'}
              {state.active_stage === 2 &&
                'Stage 2: MCP Runtime Governance Console (JSON-RPC 2.0 Policy Proxy)'}
              {state.active_stage === 3 &&
                'Stage 3: ServiceNow Fluent Order-to-Cash Workspace (x_ent_erp_ovl)'}
            </span>
            <span className="badge badge-emerald">Stage {state.active_stage} of 3</span>
          </div>

          <div className="pane-body">
            {/* Cross-Stage Trace Banner */}
            <div
              className="surface-card"
              style={{
                padding: '12px 16px',
                backgroundColor: 'var(--bg-elevated)',
                borderColor: 'rgba(14, 165, 233, 0.35)',
                gap: '8px',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '8px',
                }}
              >
                <span
                  style={{
                    fontSize: '11.5px',
                    fontWeight: 600,
                    color: '#7dd3fc',
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                  }}
                >
                  🔗 Cross-Stage Cryptographic Trace Context (Joins Okta → MCP → AWS → ServiceNow)
                </span>
                <span className="badge badge-cyan">W3C Trace Context</span>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                  gap: '10px',
                  fontSize: '11.5px',
                }}
              >
                <div>
                  <div style={{ color: 'var(--text-muted)', fontSize: '10.5px' }}>
                    CORRELATION_ID
                  </div>
                  <code className="mono" style={{ color: 'var(--text-primary)' }}>
                    {state.correlation_id}
                  </code>
                </div>
                <div>
                  <div style={{ color: 'var(--text-muted)', fontSize: '10.5px' }}>
                    W3C TRACEPARENT
                  </div>
                  <code className="mono" style={{ color: 'var(--text-secondary)' }}>
                    {state.traceparent}
                  </code>
                </div>
                <div>
                  <div style={{ color: 'var(--text-muted)', fontSize: '10.5px' }}>
                    AWS_REQUEST_ID (x-amzn-requestid)
                  </div>
                  <code className="mono" style={{ color: '#6ee7b7' }}>
                    {activeAwsRequestId}
                  </code>
                </div>
              </div>
            </div>

            {/* STAGE 1 VIEW */}
            {state.active_stage === 1 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {tokenBundle?.status === 'ATTACK_BLOCKED' && (
                  <div
                    className="surface-card"
                    style={{
                      backgroundColor: 'var(--accent-crimson-dim)',
                      borderColor: 'var(--accent-crimson)',
                      padding: '16px',
                      gap: '8px',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                      }}
                    >
                      <span
                        style={{
                          fontWeight: 700,
                          color: '#fca5a5',
                          fontSize: '14px',
                        }}
                      >
                        🛡️ Zero-Trust Boundary Enforcement: Attack Blocked (
                        {tokenBundle.error_code})
                      </span>
                      <span className="badge badge-crimson">ATTACK_BLOCKED</span>
                    </div>
                    <p style={{ color: '#fecaca', fontSize: '13px' }}>
                      {tokenBundle.error_detail}
                    </p>
                  </div>
                )}

                {!tokenBundle ? (
                  <div className="surface-card" style={{ gap: '12px' }}>
                    <div className="section-title">
                      Ready to Inspect Cross-Cloud Delegated Agent Identity
                    </div>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '13px' }}>
                      Click <strong>&quot;1A. Execute Valid ID-JAG + GCP→AWS OBO Exchange&quot;</strong>{' '}
                      in the Left Pane (or run the Full 3-Stage Journey) to inspect the 4-hop token
                      transformation across Auth0, Okta, GCP Vertex AI, and AWS STS.
                    </p>
                    <div>
                      <button
                        type="button"
                        className="btn btn-primary"
                        onClick={() =>
                          onChangeState(executeStage1TokenExchange(state, 'NONE'))
                        }
                      >
                        🟢 Execute Valid Stage 1 Token Exchange
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="grid-2">
                    {/* Hop 1 */}
                    <div className="surface-card" style={{ gap: '10px', padding: '16px' }}>
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: '8px',
                        }}
                      >
                        <span style={{ fontWeight: 600, fontSize: '13px' }}>
                          Hop 1: Auth0 User Session JWT
                        </span>
                        <span className="badge badge-amber">
                          STRIPPED AT FRONTDOOR (Invariant 1)
                        </span>
                      </div>
                      <p style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                        User authenticates via Auth0 OIDC. Raw session JWT is terminated at the API
                        gateway and never forwarded to downstream cloud providers.
                      </p>
                      <pre className="code-block">
                        {JSON.stringify(
                          {
                            header: tokenBundle.inbound_auth0_jwt.header,
                            payload: tokenBundle.inbound_auth0_jwt.payload,
                            stripped_at_frontdoor:
                              tokenBundle.inbound_auth0_jwt.stripped_at_frontdoor,
                          },
                          null,
                          2
                        )}
                      </pre>
                    </div>

                    {/* Hop 2 */}
                    <div className="surface-card" style={{ gap: '10px', padding: '16px' }}>
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: '8px',
                        }}
                      >
                        <span style={{ fontWeight: 600, fontSize: '13px' }}>
                          Hop 2: Okta Cross-App ID-JAG (typ: oauth-id-jag+jwt)
                        </span>
                        <span className="badge badge-cyan">RFC 8693 → RFC 7523</span>
                      </div>
                      <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>
                        SHA-256 Fingerprint:{' '}
                        <code className="mono" style={{ color: '#7dd3fc' }}>
                          {tokenBundle.okta_id_jag_jwt.sha256_fingerprint}
                        </code>
                      </div>
                      <pre className="code-block">
                        {JSON.stringify(
                          {
                            header: tokenBundle.okta_id_jag_jwt.header,
                            payload: tokenBundle.okta_id_jag_jwt.payload,
                          },
                          null,
                          2
                        )}
                      </pre>
                    </div>

                    {/* Hop 3 */}
                    <div className="surface-card" style={{ gap: '10px', padding: '16px' }}>
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: '8px',
                        }}
                      >
                        <span style={{ fontWeight: 600, fontSize: '13px' }}>
                          Hop 3: GCP Vertex AI Service Account OIDC
                        </span>
                        <span className="badge badge-emerald">Google-Signed OIDC</span>
                      </div>
                      <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>
                        Workload Identity:{' '}
                        <code className="mono" style={{ color: '#6ee7b7' }}>
                          {tokenBundle.gcp_oidc_token.service_account}
                        </code>
                      </div>
                      <pre className="code-block">
                        {JSON.stringify(tokenBundle.gcp_oidc_token, null, 2)}
                      </pre>
                    </div>

                    {/* Hop 4 */}
                    <div className="surface-card" style={{ gap: '10px', padding: '16px' }}>
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: '8px',
                        }}
                      >
                        <span style={{ fontWeight: 600, fontSize: '13px' }}>
                          Hop 4: AWS STS AssumeRoleWithWebIdentity
                        </span>
                        <span
                          className={
                            tokenBundle.status === 'VALIDATED'
                              ? 'badge badge-emerald'
                              : 'badge badge-crimson'
                          }
                        >
                          {tokenBundle.status}
                        </span>
                      </div>
                      <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>
                        Assumed Role ARN:{' '}
                        <code className="mono" style={{ color: 'var(--text-primary)' }}>
                          {tokenBundle.aws_sts_session.assumed_role_arn}
                        </code>
                      </div>
                      <pre className="code-block">
                        {JSON.stringify(tokenBundle.aws_sts_session, null, 2)}
                      </pre>
                    </div>
                  </div>
                )}

                {tokenBundle?.status === 'VALIDATED' && (
                  <div
                    className="surface-card"
                    style={{
                      padding: '14px 16px',
                      backgroundColor: 'var(--accent-emerald-dim)',
                      borderColor: 'rgba(16, 185, 129, 0.35)',
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      flexWrap: 'wrap',
                      gap: '12px',
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 600, color: '#6ee7b7' }}>
                        ✓ Stage 1 Cryptographic Identity Chain Verified
                      </div>
                      <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                        Proceed to Stage 2 to inspect the MCP Policy Proxy intercepting the agent’s
                        JSON-RPC tool call.
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn btn-emerald btn-sm"
                      onClick={() => handleSelectStage(2)}
                    >
                      Continue to Stage 2: MCP Policy Proxy →
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* STAGE 2 VIEW */}
            {state.active_stage === 2 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {!mcpResult ? (
                  <div className="surface-card" style={{ gap: '12px' }}>
                    <div className="section-title">
                      MCP Runtime Governance Proxy Ready for Evaluation
                    </div>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '13px' }}>
                      Select a Stage 2 control on the left to evaluate an MCP{' '}
                      <code className="mono">tools/call</code> request through the 4-Gate Policy
                      Evaluation Pipeline.
                    </p>
                    <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className="btn btn-primary"
                        onClick={() =>
                          onChangeState(executeStage2McpPolicy(state, 'COMPLIANT_AUDIT'))
                        }
                      >
                        🟢 Evaluate MCP tools/call (audit_and_release_credit_hold)
                      </button>
                      <button
                        type="button"
                        className="btn"
                        onClick={() =>
                          onChangeState(executeStage2McpPolicy(state, 'LOW_VALUE_AUTO'))
                        }
                      >
                        🟢 Evaluate Low-Value Call ($180 &lt;= $200)
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    {/* 4-Gate Policy Evaluation Pipeline Status Cards */}
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(185px, 1fr))',
                        gap: '12px',
                      }}
                    >
                      <div className="surface-card" style={{ padding: '14px', gap: '6px' }}>
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                          }}
                        >
                          <span style={{ fontSize: '12px', fontWeight: 600 }}>
                            1. RBAC Tool Allowlist
                          </span>
                          <span
                            className={
                              mcpResult.rbac_status === 'PASS'
                                ? 'badge badge-emerald'
                                : 'badge badge-crimson'
                            }
                          >
                            {mcpResult.rbac_status}
                          </span>
                        </div>
                        <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>
                          Persona <code className="mono">{state.persona}</code> checked against{' '}
                          <code className="mono">tool-allowlist.json</code>
                        </div>
                      </div>

                      <div className="surface-card" style={{ padding: '14px', gap: '6px' }}>
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                          }}
                        >
                          <span style={{ fontSize: '12px', fontWeight: 600 }}>
                            2. Regex DLP Scanner
                          </span>
                          <span
                            className={
                              mcpResult.dlp_status === 'PASS'
                                ? 'badge badge-emerald'
                                : 'badge badge-crimson'
                            }
                          >
                            {mcpResult.dlp_status}
                          </span>
                        </div>
                        <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>
                          {mcpResult.dlp_matched_rule
                            ? `Blocked by rule: ${mcpResult.dlp_matched_rule}`
                            : 'Zero SSN / Bearer / AWS secret leaks detected'}
                        </div>
                      </div>

                      <div className="surface-card" style={{ padding: '14px', gap: '6px' }}>
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                          }}
                        >
                          <span style={{ fontSize: '12px', fontWeight: 600 }}>
                            3. HITL Threshold ($200)
                          </span>
                          <span
                            className={
                              mcpResult.hitl_status === 'PENDING_HUMAN_APPROVAL'
                                ? 'badge badge-amber'
                                : mcpResult.hitl_status === 'AUTO_APPROVED'
                                ? 'badge badge-emerald'
                                : 'badge'
                            }
                          >
                            {mcpResult.hitl_status}
                          </span>
                        </div>
                        <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>
                          {mcpResult.hitl_ticket_id
                            ? `Escalated Ticket: ${mcpResult.hitl_ticket_id}`
                            : 'Financial exposure policy gate'}
                        </div>
                      </div>

                      <div className="surface-card" style={{ padding: '14px', gap: '6px' }}>
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                          }}
                        >
                          <span style={{ fontSize: '12px', fontWeight: 600 }}>
                            4. OpenTelemetry W3C Trace
                          </span>
                          <span className="badge badge-cyan">INJECTED</span>
                        </div>
                        <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>
                          Propagates <code className="mono">_meta.traceparent</code> &amp;{' '}
                          <code className="mono">correlation_id</code>
                        </div>
                      </div>
                    </div>

                    {/* HITL Escalation Amber Callout Banner */}
                    {mcpResult.hitl_status === 'PENDING_HUMAN_APPROVAL' && (
                      <div
                        className="surface-card"
                        style={{
                          backgroundColor: 'var(--accent-amber-dim)',
                          borderColor: 'var(--accent-amber)',
                          padding: '14px 16px',
                          flexDirection: 'row',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          flexWrap: 'wrap',
                          gap: '12px',
                        }}
                      >
                        <div>
                          <div style={{ fontWeight: 700, color: '#fcd34d', fontSize: '13.5px' }}>
                            ⚠️ HITL Financial Threshold Exceeded (&gt; $200 USD) — Escalated to
                            ServiceNow ({mcpResult.hitl_ticket_id || state.selected_order_id})
                          </div>
                          <div style={{ fontSize: '12px', color: 'var(--text-primary)' }}>
                            Autonomous execution paused. Human operator review and Bedrock SigV4
                            advisory required in ServiceNow Order-to-Cash Workspace.
                          </div>
                        </div>
                        <button
                          type="button"
                          className="btn btn-amber btn-sm"
                          onClick={() => handleSelectStage(3)}
                        >
                          Proceed to Stage 3: ServiceNow HITL Release Workspace →
                        </button>
                      </div>
                    )}

                    {/* Side-by-side JSON-RPC 2.0 Request & Interceptor Response */}
                    <div className="grid-2">
                      <div className="surface-card" style={{ padding: '14px', gap: '10px' }}>
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                          }}
                        >
                          <span style={{ fontWeight: 600, fontSize: '12.5px' }}>
                            Inbound MCP JSON-RPC 2.0 Request (tools/call)
                          </span>
                          <span className="badge badge-cyan">
                            {mcpResult.jsonrpc_request.params.name}
                          </span>
                        </div>
                        <pre className="code-block">
                          {JSON.stringify(mcpResult.jsonrpc_request, null, 2)}
                        </pre>
                      </div>

                      <div className="surface-card" style={{ padding: '14px', gap: '10px' }}>
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                          }}
                        >
                          <span style={{ fontWeight: 600, fontSize: '12.5px' }}>
                            MCP Policy Proxy Response
                          </span>
                          <span
                            className={
                              mcpResult.overall_decision === 'ALLOWED'
                                ? 'badge badge-emerald'
                                : mcpResult.overall_decision === 'ESCALATED_HITL'
                                ? 'badge badge-amber'
                                : 'badge badge-crimson'
                            }
                          >
                            {mcpResult.overall_decision}
                          </span>
                        </div>
                        <pre className="code-block">
                          {JSON.stringify(mcpResult.jsonrpc_response, null, 2)}
                        </pre>
                      </div>
                    </div>
                  </>
                )}
              </div>
            )}

            {/* STAGE 3 VIEW */}
            {state.active_stage === 3 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {/* 5 Order-to-Cash Process Tabs + All Stages */}
                <div
                  style={{
                    display: 'flex',
                    gap: '6px',
                    flexWrap: 'wrap',
                    borderBottom: '1px solid var(--border-subtle)',
                    paddingBottom: '10px',
                  }}
                >
                  {ERP_PROCESS_TABS.map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      className={`btn btn-sm ${
                        erpFilter === tab.id ? 'btn-primary' : ''
                      }`}
                      onClick={() => setErpFilter(tab.id)}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                {/* Interactive ServiceNow Records Table */}
                <div className="data-table-wrapper">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Order ID</th>
                        <th>Customer</th>
                        <th>Process</th>
                        <th>Amount</th>
                        <th>Risk Tier</th>
                        <th>Status</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredErpRecords.map((rec) => {
                        const isSelected = rec.order_id === state.selected_order_id;
                        return (
                          <tr
                            key={rec.sys_id}
                            className={`clickable-row ${isSelected ? 'selected-row' : ''}`}
                            onClick={() => handleSelectRecord(rec)}
                          >
                            <td className="mono" style={{ fontWeight: 600 }}>
                              {rec.order_id}
                            </td>
                            <td>{rec.customer_name}</td>
                            <td>
                              <span className="badge">{rec.process}</span>
                            </td>
                            <td className="mono">{formatUsd(rec.amount_usd)}</td>
                            <td>
                              <span className={getRiskBadgeClass(rec.risk_tier)}>
                                {rec.risk_tier}
                              </span>
                            </td>
                            <td>
                              <span className={getStatusBadgeClass(rec.current_status)}>
                                {rec.current_status}
                              </span>
                            </td>
                            <td onClick={(e) => e.stopPropagation()}>
                              <button
                                type="button"
                                className="btn btn-primary btn-sm"
                                disabled={rec.current_status !== 'BLOCKED'}
                                onClick={() =>
                                  onChangeState(
                                    executeStage3BedrockAudit(state, rec.order_id, false)
                                  )
                                }
                              >
                                Run Agentic Audit
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Security Invariant 1 Callout */}
                <div
                  className="surface-card"
                  style={{
                    padding: '12px 16px',
                    backgroundColor: 'rgba(14, 165, 233, 0.08)',
                    borderColor: 'rgba(14, 165, 233, 0.3)',
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '12px',
                    flexWrap: 'wrap',
                  }}
                >
                  <div style={{ fontSize: '12.5px' }}>
                    <strong style={{ color: '#7dd3fc' }}>🔒 Security Invariant 1:</strong>{' '}
                    <em>
                      &quot;Automated flows NEVER set RELEASED. Status remains PROCESSING until an
                      authenticated callback is received.&quot;
                    </em>
                  </div>
                  <span className="badge badge-cyan">x_ent_erp_ovl GlideRecord Guard</span>
                </div>

                {/* Selected Record Detail & Bedrock SigV4 Audit Panel */}
                {selectedRecord && (
                  <div className="grid-2">
                    <div className="surface-card" style={{ padding: '16px', gap: '12px' }}>
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                        }}
                      >
                        <span style={{ fontWeight: 600, fontSize: '13px' }}>
                          Selected Record: {selectedRecord.order_id} ({selectedRecord.customer_name})
                        </span>
                        <span className={getStatusBadgeClass(selectedRecord.current_status)}>
                          {selectedRecord.current_status}
                        </span>
                      </div>

                      <div
                        style={{
                          display: 'grid',
                          gridTemplateColumns: 'repeat(3, 1fr)',
                          gap: '8px',
                          backgroundColor: 'var(--bg-elevated)',
                          padding: '10px',
                          borderRadius: 'var(--radius-sm)',
                          border: '1px solid var(--border-subtle)',
                        }}
                      >
                        <div>
                          <div style={{ fontSize: '10.5px', color: 'var(--text-muted)' }}>
                            Credit Limit
                          </div>
                          <div className="mono" style={{ fontWeight: 600, fontSize: '12.5px' }}>
                            {formatUsd(selectedRecord.credit_limit_usd)}
                          </div>
                        </div>
                        <div>
                          <div style={{ fontSize: '10.5px', color: 'var(--text-muted)' }}>
                            Current Exposure
                          </div>
                          <div className="mono" style={{ fontWeight: 600, fontSize: '12.5px' }}>
                            {formatUsd(selectedRecord.current_exposure_usd)}
                          </div>
                        </div>
                        <div>
                          <div style={{ fontSize: '10.5px', color: 'var(--text-muted)' }}>
                            Days Past Due
                          </div>
                          <div className="mono" style={{ fontWeight: 600, fontSize: '12.5px' }}>
                            {selectedRecord.days_past_due} days
                          </div>
                        </div>
                      </div>

                      <div>
                        <div
                          style={{
                            fontSize: '11px',
                            color: 'var(--text-secondary)',
                            marginBottom: '4px',
                            fontWeight: 600,
                          }}
                        >
                          AI Justification &amp; Work Notes Journal (ai_justification):
                        </div>
                        <div className="code-block" style={{ fontSize: '11.5px' }}>
                          {selectedRecord.ai_justification}
                        </div>
                      </div>
                    </div>

                    {/* AWS SigV4 Signed InvokeModel Request Inspector */}
                    <div className="surface-card" style={{ padding: '16px', gap: '10px' }}>
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                        }}
                      >
                        <span style={{ fontWeight: 600, fontSize: '13px' }}>
                          AWS SigV4 Signed InvokeModel Request Inspector
                        </span>
                        <span
                          className={
                            sigv4?.http_status === 504
                              ? 'badge badge-crimson'
                              : 'badge badge-emerald'
                          }
                        >
                          {sigv4 ? `HTTP ${sigv4.http_status}` : 'Ready'}
                        </span>
                      </div>

                      {sigv4 ? (
                        <pre className="code-block">
                          {JSON.stringify(
                            {
                              endpoint: sigv4.endpoint,
                              model_id: sigv4.model_id,
                              canonical_headers: sigv4.canonical_headers,
                              Authorization: sigv4.authorization_header_masked,
                              'x-amzn-requestid': sigv4.aws_request_id,
                              advisory_summary: sigv4.advisory_summary,
                            },
                            null,
                            2
                          )}
                        </pre>
                      ) : (
                        <div
                          className="code-block"
                          style={{ color: 'var(--text-secondary)', fontSize: '12px' }}
                        >
                          Click &quot;Run Agentic Audit&quot; on any BLOCKED record (or button 3A in
                          the Left Pane) to inspect the outbound AWS SigV4 signed request from
                          ServiceNow Script Include <code className="mono">BedrockAgentClient</code>
                          .
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Interactive Scripted REST Callback Panel */}
                <div className="surface-card" style={{ padding: '16px', gap: '12px' }}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: '8px',
                    }}
                  >
                    <div>
                      <span style={{ fontWeight: 600, fontSize: '13.5px' }}>
                        Interactive Scripted REST Callback Panel (
                        <code className="mono">POST /api/x_ent_erp_ovl/v1/agent-callback</code>)
                      </span>
                    </div>
                    <span className="badge badge-amber">HITL Final Authority</span>
                  </div>

                  <div className="grid-2">
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      <label
                        htmlFor="justification-template-select"
                        style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}
                      >
                        Select Auditor Justification Template:
                      </label>
                      <select
                        id="justification-template-select"
                        className="select-control"
                        value={callbackJustification}
                        onChange={(e) => setCallbackJustification(e.target.value)}
                      >
                        {JUSTIFICATION_TEMPLATES.map((tpl) => (
                          <option key={tpl} value={tpl}>
                            {tpl}
                          </option>
                        ))}
                      </select>

                      <input
                        type="text"
                        aria-label="Custom Auditor Justification"
                        className="input-control"
                        value={callbackJustification}
                        onChange={(e) => setCallbackJustification(e.target.value)}
                        placeholder="Enter auditor justification..."
                      />
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        gap: '10px',
                      }}
                    >
                      <div>
                        <div
                          style={{
                            fontSize: '11.5px',
                            color: 'var(--text-secondary)',
                            marginBottom: '6px',
                          }}
                        >
                          <code className="mono">X-Agent-Callback-Token</code> Header Mode:
                        </div>
                        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                          <button
                            type="button"
                            className={`btn btn-sm ${
                              useValidCallbackToken ? 'btn-emerald' : ''
                            }`}
                            onClick={() => setUseValidCallbackToken(true)}
                          >
                            ✓ Valid Constant-Time Secret
                          </button>
                          <button
                            type="button"
                            className={`btn btn-sm ${
                              !useValidCallbackToken ? 'btn-danger' : ''
                            }`}
                            onClick={() => setUseValidCallbackToken(false)}
                          >
                            ✗ Invalid/Tampered Token
                          </button>
                        </div>
                      </div>

                      <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          className="btn btn-emerald"
                          onClick={() =>
                            onChangeState(
                              executeStage3HitlCallback(
                                state,
                                state.selected_order_id,
                                'APPROVED',
                                callbackJustification,
                                useValidCallbackToken
                              )
                            )
                          }
                        >
                          POST Callback: APPROVE &amp; RELEASE
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger"
                          onClick={() =>
                            onChangeState(
                              executeStage3HitlCallback(
                                state,
                                state.selected_order_id,
                                'DENIED',
                                callbackJustification,
                                useValidCallbackToken
                              )
                            )
                          }
                        >
                          POST Callback: DENY &amp; RE-BLOCK
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </main>

        {/* 4. RIGHT PANE — Forensic Telemetry & Dual Audit Trail */}
        <aside className="pane">
          <div className="pane-header">
            <span>Forensic Telemetry &amp; Dual Audit Trail</span>
            <span className="badge badge-emerald">Immutable</span>
          </div>

          {/* Sub-tabs */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(2, 1fr)',
              gap: '6px',
              padding: '10px 16px',
              backgroundColor: 'var(--bg-surface)',
              borderBottom: '1px solid var(--border-subtle)',
            }}
          >
            <button
              type="button"
              className={`btn btn-sm ${rightTab === 'sn_events' ? 'btn-primary' : ''}`}
              onClick={() => setRightTab('sn_events')}
            >
              Audit Events ({state.sn_audit_events.length})
            </button>
            <button
              type="button"
              className={`btn btn-sm ${rightTab === 'sys_audit' ? 'btn-primary' : ''}`}
              onClick={() => setRightTab('sys_audit')}
            >
              Field History ({state.sys_audit_log.length})
            </button>
            <button
              type="button"
              className={`btn btn-sm ${rightTab === 'telemetry' ? 'btn-primary' : ''}`}
              onClick={() => setRightTab('telemetry')}
            >
              Live Telemetry ({state.telemetry_stream.length})
            </button>
            <button
              type="button"
              className={`btn btn-sm ${rightTab === 'contracts' ? 'btn-primary' : ''}`}
              onClick={() => setRightTab('contracts')}
            >
              Policy &amp; IaC Contracts
            </button>
          </div>

          <div className="pane-body">
            {/* Sub-tab 1: Audit Events (x_ent_erp_ovl_audit_events) */}
            {rightTab === 'sn_events' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>
                  Append-only custom table{' '}
                  <code className="mono">x_ent_erp_ovl_audit_events</code> joining ServiceNow events
                  with MCP <code className="mono">correlation_id</code> and Bedrock{' '}
                  <code className="mono">aws_request_id</code>.
                </div>
                {state.sn_audit_events.map((evt) => (
                  <div
                    key={evt.event_id}
                    className="surface-card"
                    style={{ padding: '12px', gap: '6px' }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                      }}
                    >
                      <span
                        className={
                          evt.event_type === 'SECURITY_BLOCK'
                            ? 'badge badge-crimson'
                            : evt.event_type === 'CALLBACK'
                            ? 'badge badge-emerald'
                            : evt.event_type === 'BEDROCK_RESULT'
                            ? 'badge badge-cyan'
                            : 'badge badge-amber'
                        }
                      >
                        {evt.event_type}
                      </span>
                      <span className="mono" style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                        HTTP {evt.http_status}
                      </span>
                    </div>

                    <div style={{ fontSize: '12px', fontWeight: 600 }}>
                      {evt.order_id} — {evt.decision}
                    </div>
                    <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>
                      {evt.note}
                    </div>

                    <div
                      className="mono"
                      style={{
                        fontSize: '10.5px',
                        color: 'var(--text-muted)',
                        display: 'grid',
                        gap: '2px',
                        marginTop: '4px',
                      }}
                    >
                      <div>actor: {evt.actor}</div>
                      <div>correlation_id: {evt.correlation_id}</div>
                      <div>aws_request_id: {evt.aws_request_id}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Sub-tab 2: Field History (sys_audit) */}
            {rightTab === 'sys_audit' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>
                  Native ServiceNow <code className="mono">sys_audit</code> field-level delta log (
                  <code className="mono">oldvalue → newvalue</code>).
                </div>
                {state.sys_audit_log.map((entry) => (
                  <div
                    key={entry.sys_id}
                    className="surface-card"
                    style={{ padding: '12px', gap: '6px' }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                      }}
                    >
                      <span className="badge badge-cyan">{entry.fieldname}</span>
                      <span className="mono" style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                        {entry.documentkey}
                      </span>
                    </div>
                    <div className="mono" style={{ fontSize: '12px' }}>
                      <span style={{ color: '#fca5a5' }}>{entry.oldvalue || '(empty)'}</span>
                      {' → '}
                      <span style={{ color: '#6ee7b7' }}>{entry.newvalue}</span>
                    </div>
                    <div
                      className="mono"
                      style={{ fontSize: '10.5px', color: 'var(--text-muted)' }}
                    >
                      table: {entry.tablename} | user: {entry.user}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Sub-tab 3: Live Telemetry Stream */}
            {rightTab === 'telemetry' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>
                  Chronological cross-cloud telemetry stream across Okta, GCP/AWS OBO, MCP, and
                  ServiceNow. Click any entry to inspect raw JSON payload.
                </div>
                {state.telemetry_stream.map((log) => {
                  const isExpanded = !!expandedTelemetryIds[log.id];
                  return (
                    <div
                      key={log.id}
                      className="surface-card"
                      style={{ padding: '12px', gap: '8px', cursor: 'pointer' }}
                      onClick={() => toggleTelemetryExpand(log.id)}
                    >
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: '6px',
                        }}
                      >
                        <span
                          className={
                            log.severity === 'CRITICAL'
                              ? 'badge badge-crimson'
                              : log.severity === 'WARN'
                              ? 'badge badge-amber'
                              : log.severity === 'SUCCESS'
                              ? 'badge badge-emerald'
                              : 'badge badge-cyan'
                          }
                        >
                          S{log.stage} · {log.layer}
                        </span>
                        <span
                          className="mono"
                          style={{ fontSize: '10.5px', color: 'var(--text-muted)' }}
                        >
                          {isExpanded ? '▼ Hide JSON' : '▶ Expand JSON'}
                        </span>
                      </div>

                      <div style={{ fontSize: '12px', fontWeight: 600 }}>{log.title}</div>

                      <div
                        className="mono"
                        style={{ fontSize: '10.5px', color: 'var(--text-muted)' }}
                      >
                        corr: {log.correlation_id}
                      </div>

                      {isExpanded && (
                        <pre
                          className="code-block"
                          onClick={(e) => e.stopPropagation()}
                          style={{ marginTop: '4px' }}
                        >
                          {JSON.stringify(log.payload, null, 2)}
                        </pre>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* Sub-tab 4: Policy & IaC Contracts */}
            {rightTab === 'contracts' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>
                  Active <code className="mono">agent-governance</code> JSON policies &amp;{' '}
                  <code className="mono">managed-infrastructure</code> Terraform HCL contracts.
                </div>

                <div className="surface-card" style={{ padding: '12px', gap: '8px' }}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    <span className="mono" style={{ fontWeight: 600, fontSize: '12px' }}>
                      tool-allowlist.json
                    </span>
                    <span className="badge badge-cyan">agent-governance</span>
                  </div>
                  <pre className="code-block">
                    {JSON.stringify(MCP_POLICY_CONTRACTS.toolAllowlist, null, 2)}
                  </pre>
                </div>

                <div className="surface-card" style={{ padding: '12px', gap: '8px' }}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    <span className="mono" style={{ fontWeight: 600, fontSize: '12px' }}>
                      dlp-classification.json
                    </span>
                    <span className="badge badge-cyan">agent-governance</span>
                  </div>
                  <pre className="code-block">
                    {JSON.stringify(MCP_POLICY_CONTRACTS.dlpClassification, null, 2)}
                  </pre>
                </div>

                <div className="surface-card" style={{ padding: '12px', gap: '8px' }}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    <span className="mono" style={{ fontWeight: 600, fontSize: '12px' }}>
                      hitl-thresholds.json
                    </span>
                    <span className="badge badge-cyan">agent-governance</span>
                  </div>
                  <pre className="code-block">
                    {JSON.stringify(MCP_POLICY_CONTRACTS.hitlThresholds, null, 2)}
                  </pre>
                </div>

                <div className="surface-card" style={{ padding: '12px', gap: '8px' }}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    <span className="mono" style={{ fontWeight: 600, fontSize: '12px' }}>
                      modules/aws-gcp-oidc-trust/main.tf
                    </span>
                    <span className="badge badge-emerald">managed-infrastructure</span>
                  </div>
                  <pre className="code-block">{TERRAFORM_CONTRACT_SNIPPETS.oidcTrustHcl}</pre>
                </div>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}

export default AgenticTransactionPage;
