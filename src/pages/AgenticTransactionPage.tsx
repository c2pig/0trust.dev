import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Play,
  RotateCcw,
  ShieldAlert,
  ShieldCheck
} from 'lucide-react';
import {
  AgentPersona,
  ErpExceptionRecord,
  ErpRecordStatus,
  JourneyStage,
  PlaygroundState
} from '../types';
import {
  executeStage1TokenExchange,
  executeStage2McpPolicy,
  executeStage3BedrockAudit,
  executeStage3HitlCallback
} from '../engine/simulationEngine';

export interface AgenticTransactionPageProps {
  state: PlaygroundState;
  onChangeState: (next: PlaygroundState) => void;
  onBackHome: () => void;
  onResetLab: () => void;
}

const JUSTIFICATION_TEMPLATES = [
  'Approved: Executive credit override verified against collateral',
  'Approved: Strategic customer expansion — temporary credit buffer authorized',
  'Denied: Exposure exceeds risk appetite; hold maintained pending wire settlement',
  'Denied: Past-due balance requires CFO sign-off prior to release'
];

function formatUsd(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0
  }).format(amount);
}

function getStatusBadge(status: ErpRecordStatus) {
  switch (status) {
    case 'BLOCKED':
      return <span className="badge badge-crimson">BLOCKED</span>;
    case 'PROCESSING':
      return <span className="badge badge-amber">AWAITING HUMAN</span>;
    case 'RELEASED':
      return <span className="badge badge-emerald">RELEASED</span>;
  }
}

export function AgenticTransactionPage({
  state,
  onChangeState,
  onBackHome,
  onResetLab
}: AgenticTransactionPageProps) {
  const [showTechProof, setShowTechProof] = useState(false);
  const [expandedLogIds, setExpandedLogIds] = useState<Record<string, boolean>>({});
  const [justification, setJustification] = useState(JUSTIFICATION_TEMPLATES[0]);
  const [isAutoPlaying, setIsAutoPlaying] = useState(false);
  const timerRefs = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      timerRefs.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const selectedRecord: ErpExceptionRecord =
    state.erp_records.find((r) => r.order_id === state.selected_order_id) ||
    state.erp_records[0];

  const stage1Done = state.token_bundle?.status === 'VALIDATED';
  const stage2Done =
    state.mcp_result !== null &&
    (state.mcp_result.overall_decision === 'ESCALATED_HITL' ||
      state.mcp_result.overall_decision === 'ALLOWED');
  const stage3Done = selectedRecord?.current_status === 'RELEASED';

  const handleSelectStage = (stage: JourneyStage) => {
    setShowTechProof(false);
    onChangeState({ ...state, active_stage: stage });
  };

  const handlePersonaChange = (persona: AgentPersona) => {
    onChangeState({ ...state, persona });
  };

  const handleGuidedWalkthrough = () => {
    timerRefs.current.forEach((id) => window.clearTimeout(id));
    timerRefs.current = [];
    setIsAutoPlaying(true);

    const s1 = executeStage1TokenExchange(
      { ...state, active_stage: 1, persona: 'erp-operator' },
      'NONE'
    );
    onChangeState(s1);

    const t1 = window.setTimeout(() => {
      const s2 = executeStage2McpPolicy({ ...s1, active_stage: 2 }, 'COMPLIANT_AUDIT');
      onChangeState(s2);

      const t2 = window.setTimeout(() => {
        const s3 = executeStage3BedrockAudit(
          { ...s2, active_stage: 3 },
          s2.selected_order_id,
          false
        );
        onChangeState(s3);
        setIsAutoPlaying(false);
      }, 950);
      timerRefs.current.push(t2);
    }, 950);
    timerRefs.current.push(t1);
  };

  const toggleLogExpand = (id: string) => {
    setExpandedLogIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const tokenBundle = state.token_bundle;
  const mcpResult = state.mcp_result;
  const sigv4 = state.bedrock_sigv4_inspection;

  return (
    <div className="mission-control">
      {/* Focused Lab Header */}
      <header className="lab-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-sm" onClick={onBackHome}>
            <ArrowLeft size={14} />
            <span>Back to Portfolio</span>
          </button>

          <div>
            <div style={{ fontSize: '15px', fontWeight: 700, color: 'var(--text-primary)' }}>
              Lab 1: Controlled AI Financial Actions
            </div>
            <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
              Goal: See how an AI assistant helps review a paused customer order without being
              allowed to approve it alone
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <button
            type="button"
            className="btn btn-emerald btn-sm"
            onClick={handleGuidedWalkthrough}
            disabled={isAutoPlaying}
          >
            <Play size={13} />
            <span>
              {isAutoPlaying ? 'Running Walkthrough...' : 'Guided Walkthrough (3 Steps)'}
            </span>
          </button>

          <button
            type="button"
            className="btn btn-sm"
            onClick={() => {
              timerRefs.current.forEach((id) => window.clearTimeout(id));
              setIsAutoPlaying(false);
              setShowTechProof(false);
              onResetLab();
            }}
          >
            <RotateCcw size={13} />
            <span>Reset Lab</span>
          </button>
        </div>
      </header>

      {/* 3-Step Visual Progress Stepper */}
      <div className="stepper-bar" role="tablist" aria-label="Lab Workflow Steps">
        <button
          type="button"
          role="tab"
          aria-selected={state.active_stage === 1}
          className={`stage-pill ${
            state.active_stage === 1 ? 'active' : stage1Done ? 'completed' : ''
          }`}
          onClick={() => handleSelectStage(1)}
        >
          <span style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span className="stage-number">{stage1Done && state.active_stage !== 1 ? '✓' : '1'}</span>
            <span>Step 1: Scoped AI Access</span>
          </span>
          {state.active_stage === 1 && <span style={{ fontSize: '11px' }}>ACTIVE</span>}
        </button>

        <span style={{ color: '#94a3b8' }} aria-hidden="true">→</span>

        <button
          type="button"
          role="tab"
          aria-selected={state.active_stage === 2}
          className={`stage-pill ${
            state.active_stage === 2 ? 'active' : stage2Done ? 'completed' : ''
          }`}
          onClick={() => handleSelectStage(2)}
        >
          <span style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span className="stage-number">{stage2Done && state.active_stage !== 2 ? '✓' : '2'}</span>
            <span>Step 2: Policy &amp; Data Guardrails</span>
          </span>
          {state.active_stage === 2 && <span style={{ fontSize: '11px' }}>ACTIVE</span>}
        </button>

        <span style={{ color: '#94a3b8' }} aria-hidden="true">→</span>

        <button
          type="button"
          role="tab"
          aria-selected={state.active_stage === 3}
          className={`stage-pill ${
            state.active_stage === 3 ? 'active' : stage3Done ? 'completed' : ''
          }`}
          onClick={() => handleSelectStage(3)}
        >
          <span style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span className="stage-number">{stage3Done && state.active_stage !== 3 ? '✓' : '3'}</span>
            <span>Step 3: Human Manager Approval</span>
          </span>
          {state.active_stage === 3 && <span style={{ fontSize: '11px' }}>ACTIVE</span>}
        </button>
      </div>

      {/* Main 3-Pane Progressive-Disclosure Workbench */}
      <div className="workbench-grid">
        {/* LEFT PANE: Active Stage Controls ONLY */}
        <aside className="pane" aria-label="Step Controls">
          <div className="pane-header">
            <span>Step {state.active_stage} Controls</span>
          </div>
          <div className="pane-body">
            {/* Scenario & Role Context */}
            <div
              style={{
                padding: '12px 14px',
                borderRadius: 'var(--radius-sm)',
                backgroundColor: 'var(--bg-canvas)',
                border: '1px solid var(--border-subtle)'
              }}
            >
              <div
                style={{
                  fontSize: '12.5px',
                  fontWeight: 700,
                  color: 'var(--text-primary)',
                  marginBottom: '4px'
                }}
              >
                Scenario: High-Value Order Review
              </div>
              <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '10px' }}>
                An employee asks AI to check a paused order ({selectedRecord.order_id} ·{' '}
                {formatUsd(selectedRecord.amount_usd)}).
              </div>
              <div style={{ fontSize: '11.5px', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '6px' }}>
                Employee Role:
              </div>
              <div style={{ display: 'flex', gap: '6px' }}>
                <button
                  type="button"
                  className={`btn btn-sm ${
                    state.persona === 'erp-operator' ? 'btn-primary' : ''
                  }`}
                  style={{ flex: 1 }}
                  onClick={() => handlePersonaChange('erp-operator')}
                >
                  Finance Operator
                </button>
                <button
                  type="button"
                  className={`btn btn-sm ${
                    state.persona === 'support-agent' ? 'btn-primary' : ''
                  }`}
                  style={{ flex: 1 }}
                  onClick={() => handlePersonaChange('support-agent')}
                >
                  Support Agent
                </button>
              </div>
            </div>

            {/* Stage 1 Controls */}
            {state.active_stage === 1 && (
              <>
                <div>
                  <div
                    style={{
                      fontSize: '13px',
                      fontWeight: 700,
                      color: 'var(--text-primary)',
                      marginBottom: '8px'
                    }}
                  >
                    1. Try Normal Flow
                  </div>
                  <button
                    type="button"
                    className="btn btn-dark"
                    style={{ width: '100%' }}
                    onClick={() =>
                      onChangeState(executeStage1TokenExchange(state, 'NONE'))
                    }
                  >
                    <span>Grant Temporary AI Access</span>
                    <ArrowRight size={15} />
                  </button>
                </div>

                <hr style={{ border: 'none', borderTop: '1px solid var(--border-subtle)' }} />

                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)' }}>
                    2. Test What Breaks Without Zero Trust
                  </div>
                  <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '2px' }}>
                    Click an attack to see how the guardrails stop it:
                  </div>

                  <button
                    type="button"
                    className="btn btn-danger-soft"
                    onClick={() =>
                      onChangeState(executeStage1TokenExchange(state, 'RAW_JWT_FORWARD'))
                    }
                  >
                    <div>
                      <div style={{ fontSize: '12.5px', fontWeight: 700 }}>
                        Attack A: Steal Employee Login
                      </div>
                      <div style={{ fontSize: '11.5px', fontWeight: 400 }}>
                        AI tries to reuse the user&apos;s personal password
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    className="btn btn-danger-soft"
                    onClick={() =>
                      onChangeState(executeStage1TokenExchange(state, 'ID_JAG_WRONG_AUD'))
                    }
                  >
                    <div>
                      <div style={{ fontSize: '12.5px', fontWeight: 700 }}>
                        Attack B: Use Pass on Wrong System
                      </div>
                      <div style={{ fontSize: '11.5px', fontWeight: 400 }}>
                        Replay a helpdesk pass inside the finance app
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    className="btn btn-danger-soft"
                    onClick={() =>
                      onChangeState(executeStage1TokenExchange(state, 'SPOOF_GCP_SA'))
                    }
                  >
                    <div>
                      <div style={{ fontSize: '12.5px', fontWeight: 700 }}>
                        Attack C: Impersonate Cloud Service
                      </div>
                      <div style={{ fontSize: '11.5px', fontWeight: 400 }}>
                        Pretend to be an approved AI across clouds
                      </div>
                    </div>
                  </button>
                </div>
              </>
            )}

            {/* Stage 2 Controls */}
            {state.active_stage === 2 && (
              <>
                <div>
                  <div
                    style={{
                      fontSize: '13px',
                      fontWeight: 700,
                      color: 'var(--text-primary)',
                      marginBottom: '8px'
                    }}
                  >
                    1. Try Normal Flow
                  </div>
                  <button
                    type="button"
                    className="btn btn-dark"
                    style={{ width: '100%' }}
                    onClick={() =>
                      onChangeState(executeStage2McpPolicy(state, 'COMPLIANT_AUDIT'))
                    }
                  >
                    <span>Run Policy &amp; Data Check</span>
                    <ArrowRight size={15} />
                  </button>
                </div>

                <hr style={{ border: 'none', borderTop: '1px solid var(--border-subtle)' }} />

                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)' }}>
                    2. Test What Breaks Without Zero Trust
                  </div>
                  <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '2px' }}>
                    Click a violation to see how the policy proxy blocks it:
                  </div>

                  <button
                    type="button"
                    className="btn btn-danger-soft"
                    onClick={() =>
                      onChangeState(executeStage2McpPolicy(state, 'DLP_SECRET_LEAK'))
                    }
                  >
                    <div>
                      <div style={{ fontSize: '12.5px', fontWeight: 700 }}>
                        Attack D: Leak Secrets or Card Data
                      </div>
                      <div style={{ fontSize: '11.5px', fontWeight: 400 }}>
                        Prompt contains an API key or credit card number
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    className="btn btn-danger-soft"
                    onClick={() =>
                      onChangeState(executeStage2McpPolicy(state, 'RBAC_VIOLATION'))
                    }
                  >
                    <div>
                      <div style={{ fontSize: '12.5px', fontWeight: 700 }}>
                        Attack E: Exceed Role Permissions
                      </div>
                      <div style={{ fontSize: '11.5px', fontWeight: 400 }}>
                        Support Agent attempts a Finance-only action
                      </div>
                    </div>
                  </button>
                </div>
              </>
            )}

            {/* Stage 3 Controls */}
            {state.active_stage === 3 && (
              <>
                <div>
                  <div
                    style={{
                      fontSize: '13px',
                      fontWeight: 700,
                      color: 'var(--text-primary)',
                      marginBottom: '8px'
                    }}
                  >
                    1. Ask AI to Review Order
                  </div>
                  <button
                    type="button"
                    className="btn btn-dark"
                    style={{ width: '100%' }}
                    onClick={() =>
                      onChangeState(
                        executeStage3BedrockAudit(state, selectedRecord.order_id, false)
                      )
                    }
                  >
                    <span>Ask AI to Review {selectedRecord.order_id}</span>
                    <ArrowRight size={15} />
                  </button>
                </div>

                <hr style={{ border: 'none', borderTop: '1px solid var(--border-subtle)' }} />

                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)' }}>
                    2. Test Failure &amp; Tampering Safeguards
                  </div>

                  <button
                    type="button"
                    className="btn btn-danger-soft"
                    onClick={() =>
                      onChangeState(
                        executeStage3BedrockAudit(state, selectedRecord.order_id, true)
                      )
                    }
                  >
                    <div>
                      <div style={{ fontSize: '12.5px', fontWeight: 700 }}>
                        Test F: AI Service Timeout
                      </div>
                      <div style={{ fontSize: '11.5px', fontWeight: 400 }}>
                        Verify the order stays safely blocked if AI fails
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    className="btn btn-danger-soft"
                    onClick={() =>
                      onChangeState(
                        executeStage3HitlCallback(
                          state,
                          selectedRecord.order_id,
                          'APPROVED',
                          'Attempted unauthenticated approval',
                          false
                        )
                      )
                    }
                  >
                    <div>
                      <div style={{ fontSize: '12.5px', fontWeight: 700 }}>
                        Test G: Forge Manager Approval
                      </div>
                      <div style={{ fontSize: '11.5px', fontWeight: 400 }}>
                        Try approving without a valid digital signature
                      </div>
                    </div>
                  </button>
                </div>
              </>
            )}
          </div>
        </aside>

        {/* CENTER PANE: Plain-English Visual Story + Collapsible Technical Proof */}
        <main className="pane" aria-label="Workflow Visualization">
          <div className="pane-header">
            <span>
              {state.active_stage === 1 && 'How Temporary AI Access Works'}
              {state.active_stage === 2 && 'How Company Guardrails Inspect Every AI Request'}
              {state.active_stage === 3 && 'Human Manager Approval & Order Release'}
            </span>
          </div>

          <div className="pane-body">
            {/* STAGE 1 CENTER */}
            {state.active_stage === 1 && (
              <>
                <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                  The AI receives a short-lived, single-purpose pass—never the employee&apos;s
                  personal login.
                </p>

                {tokenBundle?.status === 'ATTACK_BLOCKED' && (
                  <div
                    style={{
                      padding: '14px 16px',
                      borderRadius: 'var(--radius-sm)',
                      backgroundColor: 'var(--accent-crimson-dim)',
                      border: '1px solid var(--accent-crimson-border)',
                      display: 'flex',
                      gap: '10px',
                      alignItems: 'flex-start'
                    }}
                  >
                    <ShieldAlert size={18} color="#dc2626" style={{ flexShrink: 0, marginTop: '2px' }} />
                    <div>
                      <div
                        style={{
                          fontSize: '13px',
                          fontWeight: 700,
                          color: 'var(--accent-crimson-ink)'
                        }}
                      >
                        Attack Blocked: {tokenBundle.error_code}
                      </div>
                      <div style={{ fontSize: '12.5px', color: 'var(--text-primary)', marginTop: '2px' }}>
                        {tokenBundle.error_detail}
                      </div>
                    </div>
                  </div>
                )}

                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <div
                    style={{
                      padding: '14px 16px',
                      borderRadius: 'var(--radius-sm)',
                      backgroundColor: 'var(--bg-canvas)',
                      border: '1px solid var(--border-strong)'
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        marginBottom: '4px'
                      }}
                    >
                      <span style={{ fontSize: '13.5px', fontWeight: 700 }}>
                        1. Employee Signs In → Login Stays Private
                      </span>
                      <span className="badge badge-emerald">LOGIN PROTECTED</span>
                    </div>
                    <p style={{ fontSize: '12.5px', color: 'var(--text-secondary)' }}>
                      The personal session stops at the gateway so the AI cannot act as the user.
                    </p>
                  </div>

                  <div style={{ textAlign: 'center', color: '#94a3b8', fontSize: '14px' }}>↓</div>

                  <div
                    style={{
                      padding: '14px 16px',
                      borderRadius: 'var(--radius-sm)',
                      backgroundColor: 'var(--bg-canvas)',
                      border: '1px solid var(--border-strong)'
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        marginBottom: '4px'
                      }}
                    >
                      <span style={{ fontSize: '13.5px', fontWeight: 700 }}>
                        2. Security System Issues a 60-Second Pass
                      </span>
                      <span className="badge badge-blue">60s EXPIRY</span>
                    </div>
                    <p style={{ fontSize: '12.5px', color: 'var(--text-secondary)' }}>
                      The AI receives a scoped pass valid ONLY to read this order&apos;s credit
                      status.
                    </p>
                  </div>

                  <div style={{ textAlign: 'center', color: '#94a3b8', fontSize: '14px' }}>↓</div>

                  <div
                    style={{
                      padding: '14px 16px',
                      borderRadius: 'var(--radius-sm)',
                      backgroundColor: 'var(--bg-canvas)',
                      border: '1px solid var(--border-strong)'
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        marginBottom: '4px'
                      }}
                    >
                      <span style={{ fontSize: '13.5px', fontWeight: 700 }}>
                        3. Finance Cloud Verifies the Pass
                      </span>
                      <span className="badge badge-emerald">VERIFIED</span>
                    </div>
                    <p style={{ fontSize: '12.5px', color: 'var(--text-secondary)' }}>
                      The cloud system checks the digital signature before allowing read-only
                      access.
                    </p>
                  </div>
                </div>

                {/* Collapsible Technical Proof */}
                <div>
                  <button
                    type="button"
                    className="proof-drawer-toggle"
                    onClick={() => setShowTechProof((p) => !p)}
                  >
                    <span>
                      Inspect Technical Proof (Decoded JWT, OIDC Claims &amp; AWS Role)
                    </span>
                    {showTechProof ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                  </button>
                  {showTechProof && (
                    <pre className="code-block" style={{ marginTop: '8px' }}>
                      {tokenBundle
                        ? JSON.stringify(
                            {
                              status: tokenBundle.status,
                              stripped_at_frontdoor:
                                tokenBundle.inbound_auth0_jwt.stripped_at_frontdoor,
                              okta_id_jag_claims: tokenBundle.okta_id_jag_jwt.payload,
                              aws_assumed_role: tokenBundle.aws_sts_session.assumed_role_arn,
                              invariants_verified: tokenBundle.aws_sts_session.invariants_verified
                            },
                            null,
                            2
                          )
                        : 'Click "Grant Temporary AI Access" on the left to generate live cryptographic proof.'}
                    </pre>
                  )}
                </div>

                {stage1Done && (
                  <div
                    style={{
                      padding: '14px 16px',
                      borderRadius: 'var(--radius-sm)',
                      backgroundColor: 'var(--accent-primary-dim)',
                      border: '1px solid var(--accent-primary-border)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '12px',
                      flexWrap: 'wrap'
                    }}
                  >
                    <span
                      style={{
                        fontSize: '13px',
                        fontWeight: 700,
                        color: 'var(--accent-primary-ink)'
                      }}
                    >
                      Step 1 Complete! Next: Check Data &amp; Policy Guardrails
                    </span>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => handleSelectStage(2)}
                    >
                      Go to Step 2 →
                    </button>
                  </div>
                )}
              </>
            )}

            {/* STAGE 2 CENTER */}
            {state.active_stage === 2 && (
              <>
                <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                  Before the AI can touch any company data, a policy gateway checks who is asking,
                  scans for leaked secrets, and flags high-value actions for human review.
                </p>

                {mcpResult &&
                  (mcpResult.overall_decision === 'DENIED_DLP' ||
                    mcpResult.overall_decision === 'DENIED_RBAC') && (
                    <div
                      style={{
                        padding: '14px 16px',
                        borderRadius: 'var(--radius-sm)',
                        backgroundColor: 'var(--accent-crimson-dim)',
                        border: '1px solid var(--accent-crimson-border)',
                        display: 'flex',
                        gap: '10px',
                        alignItems: 'flex-start'
                      }}
                    >
                      <ShieldAlert
                        size={18}
                        color="#dc2626"
                        style={{ flexShrink: 0, marginTop: '2px' }}
                      />
                      <div>
                        <div
                          style={{
                            fontSize: '13px',
                            fontWeight: 700,
                            color: 'var(--accent-crimson-ink)'
                          }}
                        >
                          Policy Blocked: {mcpResult.overall_decision}
                        </div>
                        <div
                          style={{
                            fontSize: '12.5px',
                            color: 'var(--text-primary)',
                            marginTop: '2px'
                          }}
                        >
                          {mcpResult.dlp_matched_rule
                            ? `Sensitive data pattern detected (${mcpResult.dlp_matched_rule}). Request stopped before reaching the AI.`
                            : 'Role permissions do not allow this action. Request denied.'}
                        </div>
                      </div>
                    </div>
                  )}

                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  <div
                    style={{
                      padding: '14px 16px',
                      borderRadius: 'var(--radius-sm)',
                      backgroundColor: 'var(--bg-canvas)',
                      border: '1px solid var(--border-strong)'
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        marginBottom: '4px'
                      }}
                    >
                      <span style={{ fontSize: '13.5px', fontWeight: 700 }}>
                        1. Role Permission Check
                      </span>
                      <span
                        className={`badge ${
                          mcpResult?.rbac_status === 'DENY' ? 'badge-crimson' : 'badge-emerald'
                        }`}
                      >
                        {mcpResult ? mcpResult.rbac_status : 'READY'}
                      </span>
                    </div>
                    <p style={{ fontSize: '12.5px', color: 'var(--text-secondary)' }}>
                      Verifies the employee&apos;s role is authorized to request an order audit.
                    </p>
                  </div>

                  <div
                    style={{
                      padding: '14px 16px',
                      borderRadius: 'var(--radius-sm)',
                      backgroundColor: 'var(--bg-canvas)',
                      border: '1px solid var(--border-strong)'
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        marginBottom: '4px'
                      }}
                    >
                      <span style={{ fontSize: '13.5px', fontWeight: 700 }}>
                        2. Sensitive Data &amp; Secret Scanner
                      </span>
                      <span
                        className={`badge ${
                          mcpResult?.dlp_status === 'BLOCK' ? 'badge-crimson' : 'badge-emerald'
                        }`}
                      >
                        {mcpResult ? mcpResult.dlp_status : 'READY'}
                      </span>
                    </div>
                    <p style={{ fontSize: '12.5px', color: 'var(--text-secondary)' }}>
                      Blocks API keys, passwords, and payment card numbers from leaving the company.
                    </p>
                  </div>

                  <div
                    style={{
                      padding: '14px 16px',
                      borderRadius: 'var(--radius-sm)',
                      backgroundColor: 'var(--bg-canvas)',
                      border: '1px solid var(--border-strong)'
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        marginBottom: '4px'
                      }}
                    >
                      <span style={{ fontSize: '13.5px', fontWeight: 700 }}>
                        3. High-Value Escalation Gate
                      </span>
                      <span className="badge badge-amber">
                        {mcpResult?.hitl_status === 'PENDING_HUMAN_APPROVAL'
                          ? 'HUMAN REQUIRED'
                          : 'POLICY ACTIVE'}
                      </span>
                    </div>
                    <p style={{ fontSize: '12.5px', color: 'var(--text-secondary)' }}>
                      Orders above $10,000 cannot be released by AI—only escalated for human
                      approval.
                    </p>
                  </div>
                </div>

                <div>
                  <button
                    type="button"
                    className="proof-drawer-toggle"
                    onClick={() => setShowTechProof((p) => !p)}
                  >
                    <span>Inspect Technical Proof (MCP JSON-RPC &amp; Policy Evaluation)</span>
                    {showTechProof ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                  </button>
                  {showTechProof && (
                    <pre className="code-block" style={{ marginTop: '8px' }}>
                      {mcpResult
                        ? JSON.stringify(
                            {
                              overall_decision: mcpResult.overall_decision,
                              jsonrpc_request: mcpResult.jsonrpc_request,
                              jsonrpc_response: mcpResult.jsonrpc_response
                            },
                            null,
                            2
                          )
                        : 'Click "Run Policy & Data Check" on the left to inspect the live MCP payload.'}
                    </pre>
                  )}
                </div>

                {stage2Done && (
                  <div
                    style={{
                      padding: '14px 16px',
                      borderRadius: 'var(--radius-sm)',
                      backgroundColor: 'var(--accent-primary-dim)',
                      border: '1px solid var(--accent-primary-border)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '12px',
                      flexWrap: 'wrap'
                    }}
                  >
                    <span
                      style={{
                        fontSize: '13px',
                        fontWeight: 700,
                        color: 'var(--accent-primary-ink)'
                      }}
                    >
                      Step 2 Complete! Next: Review &amp; Sign Off as Human Manager
                    </span>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => handleSelectStage(3)}
                    >
                      Go to Step 3 →
                    </button>
                  </div>
                )}
              </>
            )}

            {/* STAGE 3 CENTER */}
            {state.active_stage === 3 && (
              <>
                <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                  Select any customer order below, ask the AI for a risk summary, and decide as the
                  human manager whether to release or keep it blocked.
                </p>

                {/* Clean Orders Table */}
                <div className="data-table-wrapper">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Order</th>
                        <th>Customer</th>
                        <th>Amount</th>
                        <th>Status</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {state.erp_records.slice(0, 4).map((rec) => {
                        const isSelected = rec.order_id === selectedRecord.order_id;
                        return (
                          <tr
                            key={rec.order_id}
                            className={`clickable-row ${isSelected ? 'selected-row' : ''}`}
                            onClick={() =>
                              onChangeState({
                                ...state,
                                selected_order_id: rec.order_id,
                                active_erp_tab: rec.process
                              })
                            }
                          >
                            <td style={{ fontWeight: 700 }}>{rec.order_id}</td>
                            <td>{rec.customer_name}</td>
                            <td style={{ fontWeight: 600 }}>{formatUsd(rec.amount_usd)}</td>
                            <td>{getStatusBadge(rec.current_status)}</td>
                            <td>
                              <button
                                type="button"
                                className="btn btn-sm"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onChangeState(
                                    executeStage3BedrockAudit(state, rec.order_id, false)
                                  );
                                }}
                              >
                                Ask AI
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* AI Advisory Card */}
                <div
                  style={{
                    padding: '14px 16px',
                    borderRadius: 'var(--radius-sm)',
                    backgroundColor: 'var(--bg-canvas)',
                    border: '1px solid var(--border-strong)'
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginBottom: '6px'
                    }}
                  >
                    <span style={{ fontSize: '13px', fontWeight: 700 }}>
                      AI Risk Recommendation ({selectedRecord.order_id})
                    </span>
                    <span className="badge badge-amber">ADVISORY ONLY</span>
                  </div>
                  <p style={{ fontSize: '12.5px', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
                    {selectedRecord.ai_justification ||
                      'Click "Ask AI to Review" to generate an AI credit risk summary for this order.'}
                  </p>
                </div>

                {/* Human Manager Decision Box */}
                <div
                  style={{
                    padding: '16px',
                    borderRadius: 'var(--radius-sm)',
                    backgroundColor: '#ffffff',
                    border: '1.5px solid var(--border-strong)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '12px'
                  }}
                >
                  <div style={{ fontSize: '13.5px', fontWeight: 700, color: 'var(--text-primary)' }}>
                    Human Manager Sign-Off
                  </div>

                  <div>
                    <label
                      htmlFor="justification-select"
                      style={{
                        display: 'block',
                        fontSize: '12px',
                        fontWeight: 600,
                        color: 'var(--text-secondary)',
                        marginBottom: '4px'
                      }}
                    >
                      Approval / Denial Reason:
                    </label>
                    <select
                      id="justification-select"
                      className="select-control"
                      value={justification}
                      onChange={(e) => setJustification(e.target.value)}
                    >
                      {JUSTIFICATION_TEMPLATES.map((tpl) => (
                        <option key={tpl} value={tpl}>
                          {tpl}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="btn btn-emerald"
                      style={{ flex: 1 }}
                      onClick={() =>
                        onChangeState(
                          executeStage3HitlCallback(
                            state,
                            selectedRecord.order_id,
                            'APPROVED',
                            justification,
                            true
                          )
                        )
                      }
                    >
                      ✓ Approve &amp; Release Order
                    </button>

                    <button
                      type="button"
                      className="btn btn-danger-soft"
                      style={{ flex: 1, justifyContent: 'center' }}
                      onClick={() =>
                        onChangeState(
                          executeStage3HitlCallback(
                            state,
                            selectedRecord.order_id,
                            'DENIED',
                            justification,
                            true
                          )
                        )
                      }
                    >
                      ✕ Deny &amp; Keep Blocked
                    </button>
                  </div>
                </div>

                {/* Completion Banner */}
                {stage3Done && (
                  <div
                    style={{
                      padding: '16px',
                      borderRadius: 'var(--radius-sm)',
                      backgroundColor: 'var(--accent-emerald-dim)',
                      border: '1px solid var(--accent-emerald-border)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '12px',
                      flexWrap: 'wrap'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <CheckCircle2 size={20} color="#059669" />
                      <div>
                        <div
                          style={{
                            fontSize: '13.5px',
                            fontWeight: 700,
                            color: 'var(--accent-emerald-ink)'
                          }}
                        >
                          Workflow Complete! Order {selectedRecord.order_id} Released Safely
                        </div>
                        <div style={{ fontSize: '12px', color: 'var(--accent-emerald-ink)' }}>
                          Every step was verified, logged, and signed off by a human manager.
                        </div>
                      </div>
                    </div>
                    <button type="button" className="btn btn-dark btn-sm" onClick={onBackHome}>
                      ← Back to Portfolio
                    </button>
                  </div>
                )}

                <div>
                  <button
                    type="button"
                    className="proof-drawer-toggle"
                    onClick={() => setShowTechProof((p) => !p)}
                  >
                    <span>
                      Inspect Technical Proof (AWS Bedrock SigV4 &amp; ServiceNow Audit)
                    </span>
                    {showTechProof ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                  </button>
                  {showTechProof && (
                    <pre className="code-block" style={{ marginTop: '8px' }}>
                      {sigv4
                        ? JSON.stringify(
                            {
                              endpoint: sigv4.endpoint,
                              aws_request_id: sigv4.aws_request_id,
                              http_status: sigv4.http_status,
                              canonical_headers: sigv4.canonical_headers,
                              authorization_header_masked: sigv4.authorization_header_masked
                            },
                            null,
                            2
                          )
                        : 'Click "Ask AI to Review" to inspect the signed AWS Bedrock request.'}
                    </pre>
                  )}
                </div>
              </>
            )}
          </div>
        </main>

        {/* RIGHT PANE: Plain-English Live Security Audit Log */}
        <aside className="pane" aria-label="Live Security Audit Log">
          <div className="pane-header">
            <span>Live Security Audit Log</span>
            <span className="badge">{state.telemetry_stream.length}</span>
          </div>

          <div className="pane-body">
            <p style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
              Every action is recorded in one linked trail.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {state.telemetry_stream.slice(0, 6).map((entry) => {
                const isExpanded = !!expandedLogIds[entry.id];
                const isCrit = entry.severity === 'CRITICAL';
                const isWarn = entry.severity === 'WARN';
                const isSuccess = entry.severity === 'SUCCESS';

                const bg = isCrit
                  ? 'var(--accent-crimson-dim)'
                  : isWarn
                    ? 'var(--accent-amber-dim)'
                    : isSuccess
                      ? 'var(--accent-emerald-dim)'
                      : 'var(--bg-canvas)';

                const border = isCrit
                  ? 'var(--accent-crimson-border)'
                  : isWarn
                    ? 'var(--accent-amber-border)'
                    : isSuccess
                      ? 'var(--accent-emerald-border)'
                      : 'var(--border-subtle)';

                const titleColor = isCrit
                  ? 'var(--accent-crimson-ink)'
                  : isWarn
                    ? 'var(--accent-amber-ink)'
                    : isSuccess
                      ? 'var(--accent-emerald-ink)'
                      : 'var(--text-primary)';

                return (
                  <div
                    key={entry.id}
                    style={{
                      padding: '12px 14px',
                      borderRadius: 'var(--radius-sm)',
                      backgroundColor: bg,
                      border: `1px solid ${border}`
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: '8px',
                        marginBottom: '4px'
                      }}
                    >
                      {isCrit ? (
                        <ShieldAlert size={15} color="#dc2626" style={{ flexShrink: 0, marginTop: '2px' }} />
                      ) : isWarn ? (
                        <AlertTriangle size={15} color="#d97706" style={{ flexShrink: 0, marginTop: '2px' }} />
                      ) : (
                        <ShieldCheck size={15} color="#059669" style={{ flexShrink: 0, marginTop: '2px' }} />
                      )}
                      <div style={{ fontSize: '12.5px', fontWeight: 700, color: titleColor }}>
                        {entry.title}
                      </div>
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        fontSize: '11px',
                        color: 'var(--text-muted)',
                        marginTop: '6px'
                      }}
                    >
                      <span className="mono">Trace: {entry.correlation_id.slice(0, 12)}…</span>
                      <button
                        type="button"
                        onClick={() => toggleLogExpand(entry.id)}
                        style={{
                          background: 'none',
                          border: 'none',
                          padding: 0,
                          color: '#0284c7',
                          fontSize: '11px',
                          fontWeight: 600,
                          cursor: 'pointer',
                          fontFamily: 'inherit'
                        }}
                      >
                        {isExpanded ? '▾ Hide Details' : '▸ View Details'}
                      </button>
                    </div>

                    {isExpanded && (
                      <pre className="code-block" style={{ marginTop: '8px', fontSize: '10.5px' }}>
                        {JSON.stringify(entry.payload, null, 2)}
                      </pre>
                    )}
                  </div>
                );
              })}
            </div>

            <div
              style={{
                padding: '12px 14px',
                borderRadius: 'var(--radius-sm)',
                backgroundColor: 'var(--bg-canvas)',
                border: '1px solid var(--border-subtle)',
                marginTop: 'auto'
              }}
            >
              <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-primary)' }}>
                Interactive Sandbox
              </div>
              <div style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>
                Simulated environment · Resets weekly.
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
