import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Loader2,
  Play,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Sparkles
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
  const [animatingHop, setAnimatingHop] = useState<number>(0); // 0 = idle, 1..3 = active hop
  const [isAiThinking, setIsAiThinking] = useState(false);
  const timerRefs = useRef<number[]>([]);

  const clearTimers = () => {
    timerRefs.current.forEach((id) => window.clearTimeout(id));
    timerRefs.current = [];
  };

  useEffect(() => {
    return () => clearTimers();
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
    clearTimers();
    setAnimatingHop(0);
    setShowTechProof(false);
    onChangeState({ ...state, active_stage: stage });
  };

  const handlePersonaChange = (persona: AgentPersona) => {
    onChangeState({ ...state, persona });
  };

  const runStage1Animated = (
    attackMode: 'NONE' | 'RAW_JWT_FORWARD' | 'ID_JAG_WRONG_AUD' | 'SPOOF_GCP_SA'
  ) => {
    clearTimers();
    const stopHop =
      attackMode === 'RAW_JWT_FORWARD'
        ? 1
        : attackMode === 'ID_JAG_WRONG_AUD'
          ? 2
          : 3;

    setAnimatingHop(1);
    if (stopHop === 1) {
      const t1 = window.setTimeout(() => {
        setAnimatingHop(0);
        onChangeState(executeStage1TokenExchange(state, attackMode));
      }, 320);
      timerRefs.current.push(t1);
      return;
    }

    const t1 = window.setTimeout(() => setAnimatingHop(2), 260);
    timerRefs.current.push(t1);

    if (stopHop === 2) {
      const t2 = window.setTimeout(() => {
        setAnimatingHop(0);
        onChangeState(executeStage1TokenExchange(state, attackMode));
      }, 560);
      timerRefs.current.push(t2);
      return;
    }

    const t2 = window.setTimeout(() => setAnimatingHop(3), 520);
    const t3 = window.setTimeout(() => {
      setAnimatingHop(0);
      onChangeState(executeStage1TokenExchange(state, attackMode));
    }, 800);
    timerRefs.current.push(t2, t3);
  };

  const runStage2Animated = (
    scenario: 'COMPLIANT_AUDIT' | 'RBAC_VIOLATION' | 'DLP_SECRET_LEAK'
  ) => {
    clearTimers();
    const stopHop = scenario === 'RBAC_VIOLATION' ? 1 : scenario === 'DLP_SECRET_LEAK' ? 2 : 3;

    setAnimatingHop(1);
    if (stopHop === 1) {
      const t1 = window.setTimeout(() => {
        setAnimatingHop(0);
        onChangeState(executeStage2McpPolicy(state, scenario));
      }, 320);
      timerRefs.current.push(t1);
      return;
    }

    const t1 = window.setTimeout(() => setAnimatingHop(2), 260);
    timerRefs.current.push(t1);

    if (stopHop === 2) {
      const t2 = window.setTimeout(() => {
        setAnimatingHop(0);
        onChangeState(executeStage2McpPolicy(state, scenario));
      }, 560);
      timerRefs.current.push(t2);
      return;
    }

    const t2 = window.setTimeout(() => setAnimatingHop(3), 520);
    const t3 = window.setTimeout(() => {
      setAnimatingHop(0);
      onChangeState(executeStage2McpPolicy(state, scenario));
    }, 800);
    timerRefs.current.push(t2, t3);
  };

  const runStage3AiReview = (orderId: string, simulateTimeout: boolean) => {
    clearTimers();
    setIsAiThinking(true);
    const t = window.setTimeout(() => {
      setIsAiThinking(false);
      onChangeState(executeStage3BedrockAudit(state, orderId, simulateTimeout));
    }, 500);
    timerRefs.current.push(t);
  };

  const handleGuidedWalkthrough = () => {
    clearTimers();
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
      }, 1000);
      timerRefs.current.push(t2);
    }, 1000);
    timerRefs.current.push(t1);
  };

  const toggleLogExpand = (id: string) => {
    setExpandedLogIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const tokenBundle = state.token_bundle;
  const mcpResult = state.mcp_result;
  const sigv4 = state.bedrock_sigv4_inspection;

  // Compute live visual states for Stage 1 Hops
  const getStage1HopState = (hop: 1 | 2 | 3): 'pending' | 'running' | 'passed' | 'blocked' => {
    if (animatingHop === hop) return 'running';
    if (animatingHop > hop) return 'passed';
    if (!tokenBundle) return 'pending';
    if (tokenBundle.status === 'VALIDATED') return 'passed';

    const failHop =
      tokenBundle.error_code === 'INVARIANT_1_RAW_JWT_FORWARD_REJECTED'
        ? 1
        : tokenBundle.error_code === 'INVARIANT_2_AUDIENCE_MISMATCH'
          ? 2
          : 3;

    if (hop < failHop) return 'passed';
    if (hop === failHop) return 'blocked';
    return 'pending';
  };

  // Compute live visual states for Stage 2 Gates
  const getStage2GateState = (
    gate: 1 | 2 | 3
  ): 'pending' | 'running' | 'passed' | 'blocked' | 'warning' => {
    if (animatingHop === gate) return 'running';
    if (animatingHop > gate) return 'passed';
    if (!mcpResult) return 'pending';

    if (gate === 1) {
      return mcpResult.rbac_status === 'DENY' ? 'blocked' : 'passed';
    }
    if (gate === 2) {
      if (mcpResult.rbac_status === 'DENY') return 'pending';
      return mcpResult.dlp_status === 'BLOCK' ? 'blocked' : 'passed';
    }
    if (mcpResult.rbac_status === 'DENY' || mcpResult.dlp_status === 'BLOCK') return 'pending';
    return mcpResult.hitl_status === 'PENDING_HUMAN_APPROVAL' ? 'warning' : 'passed';
  };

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
              Interactive Zero Trust Simulator · Test how AI is allowed to assist without risking
              unauthorized payouts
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
              clearTimers();
              setIsAutoPlaying(false);
              setAnimatingHop(0);
              setIsAiThinking(false);
              setShowTechProof(false);
              onResetLab();
            }}
          >
            <RotateCcw size={13} />
            <span>Reset Lab</span>
          </button>
        </div>
      </header>

      {/* Plain-English Mission Storyboard Banner */}
      <div className="mission-banner">
        <div style={{ maxWidth: '820px' }}>
          <div
            style={{
              fontSize: '11.5px',
              fontWeight: 700,
              color: '#1d4ed8',
              textTransform: 'uppercase',
              letterSpacing: '0.06em',
              marginBottom: '3px'
            }}
          >
            What You Are Testing Here
          </div>
          <div style={{ fontSize: '13px', color: '#1e293b', lineHeight: 1.5 }}>
            A customer order is paused for a credit check. An employee asks an{' '}
            <strong>AI assistant</strong> to review it. Walk through the{' '}
            <strong>3 Security Gates</strong> below—or trigger a <strong>Red Attack</strong> on the
            left—to see how Zero Trust stops password theft, secret leaks, and unauthorized AI
            approvals.
          </div>
        </div>
        <div style={{ fontSize: '12px', fontWeight: 600, color: '#1e40af' }}>
          Current Order: {selectedRecord.order_id} ({formatUsd(selectedRecord.amount_usd)})
        </div>
      </div>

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
            <span className="stage-number">
              {stage1Done && state.active_stage !== 1 ? '✓' : '1'}
            </span>
            <span>Step 1: Scoped AI Access</span>
          </span>
          {state.active_stage === 1 && <span style={{ fontSize: '11px' }}>ACTIVE</span>}
        </button>

        <span style={{ color: '#94a3b8' }} aria-hidden="true">
          →
        </span>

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
            <span className="stage-number">
              {stage2Done && state.active_stage !== 2 ? '✓' : '2'}
            </span>
            <span>Step 2: Policy &amp; Data Guardrails</span>
          </span>
          {state.active_stage === 2 && <span style={{ fontSize: '11px' }}>ACTIVE</span>}
        </button>

        <span style={{ color: '#94a3b8' }} aria-hidden="true">
          →
        </span>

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
            <span className="stage-number">
              {stage3Done && state.active_stage !== 3 ? '✓' : '3'}
            </span>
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
            {/* Role Selector */}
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
                  fontSize: '12px',
                  fontWeight: 700,
                  color: 'var(--text-primary)',
                  marginBottom: '6px'
                }}
              >
                Who Is Asking the AI?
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
                    disabled={animatingHop > 0}
                    onClick={() => runStage1Animated('NONE')}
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
                    Click an attack to watch the security gate stop it:
                  </div>

                  <button
                    type="button"
                    className="btn btn-danger-soft"
                    disabled={animatingHop > 0}
                    onClick={() => runStage1Animated('RAW_JWT_FORWARD')}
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
                    disabled={animatingHop > 0}
                    onClick={() => runStage1Animated('ID_JAG_WRONG_AUD')}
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
                    disabled={animatingHop > 0}
                    onClick={() => runStage1Animated('SPOOF_GCP_SA')}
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
                    disabled={animatingHop > 0}
                    onClick={() => runStage2Animated('COMPLIANT_AUDIT')}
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
                    Click a violation to watch the policy proxy block it:
                  </div>

                  <button
                    type="button"
                    className="btn btn-danger-soft"
                    disabled={animatingHop > 0}
                    onClick={() => runStage2Animated('DLP_SECRET_LEAK')}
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
                    disabled={animatingHop > 0}
                    onClick={() => runStage2Animated('RBAC_VIOLATION')}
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
                    disabled={isAiThinking}
                    onClick={() => runStage3AiReview(selectedRecord.order_id, false)}
                  >
                    <span>
                      {isAiThinking
                        ? 'AI Analyzing Order...'
                        : `Ask AI to Review ${selectedRecord.order_id}`}
                    </span>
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
                    disabled={isAiThinking}
                    onClick={() => runStage3AiReview(selectedRecord.order_id, true)}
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

        {/* CENTER PANE: Interactive Simulator + Plain-English Visual Story */}
        <main className="pane" aria-label="Workflow Visualization">
          <div className="pane-header">
            <span>
              {state.active_stage === 1 && 'Step 1 Simulator: Temporary AI Access'}
              {state.active_stage === 2 && 'Step 2 Simulator: Policy & Data Guardrails'}
              {state.active_stage === 3 && 'Step 3 Simulator: Human Manager Approval'}
            </span>
            {animatingHop > 0 && (
              <span className="badge badge-blue">
                <Loader2 size={12} /> CHECKING GATE {animatingHop}...
              </span>
            )}
          </div>

          <div className="pane-body">
            {/* STAGE 1 CENTER */}
            {state.active_stage === 1 && (
              <>
                {/* Live Prompt & Action Simulator Box */}
                <div className="prompt-sim-box">
                  <div style={{ flex: 1 }}>
                    <div
                      style={{
                        fontSize: '11px',
                        fontWeight: 700,
                        color: 'var(--text-muted)',
                        textTransform: 'uppercase',
                        marginBottom: '2px'
                      }}
                    >
                      Employee Request to AI
                    </div>
                    <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>
                      &ldquo;Check {selectedRecord.customer_name}&apos;s credit status for order{' '}
                      {selectedRecord.order_id}.&rdquo;
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-emerald btn-sm"
                    disabled={animatingHop > 0}
                    onClick={() => runStage1Animated('NONE')}
                  >
                    <Play size={13} />
                    <span>{stage1Done ? 'Re-Run Step 1' : 'Run Step 1'}</span>
                  </button>
                </div>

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
                        Attack Stopped: {tokenBundle.error_code}
                      </div>
                      <div
                        style={{
                          fontSize: '12.5px',
                          color: 'var(--text-primary)',
                          marginTop: '2px'
                        }}
                      >
                        {tokenBundle.error_detail}
                      </div>
                    </div>
                  </div>
                )}

                {/* 3 Live Animated Gates (Start WAITING -> RUNNING -> PASSED / BLOCKED) */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {([
                    {
                      hop: 1 as const,
                      title: '1. Employee Signs In → Personal Login Stays Private',
                      desc: 'Your personal login stops at the front door so the AI can never impersonate you.',
                      passBadge: 'LOGIN PROTECTED',
                      failBadge: 'BLOCKED AT GATE 1'
                    },
                    {
                      hop: 2 as const,
                      title: '2. Security System Issues a 60-Second Scoped Pass',
                      desc: 'The AI gets a temporary pass valid ONLY for reading this finance order.',
                      passBadge: '60s PASS ISSUED',
                      failBadge: 'BLOCKED AT GATE 2'
                    },
                    {
                      hop: 3 as const,
                      title: '3. Finance Cloud Verifies the Digital Signature',
                      desc: 'AWS checks the cryptographic proof before granting read-only access.',
                      passBadge: 'ACCESS VERIFIED',
                      failBadge: 'BLOCKED AT GATE 3'
                    }
                  ]).map((item, idx) => {
                    const s = getStage1HopState(item.hop);
                    return (
                      <React.Fragment key={item.hop}>
                        {idx > 0 && (
                          <div style={{ textAlign: 'center', color: '#94a3b8', fontSize: '14px' }}>
                            ↓
                          </div>
                        )}
                        <div className={`gate-card ${s}`}>
                          <div
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              marginBottom: '4px'
                            }}
                          >
                            <span style={{ fontSize: '13.5px', fontWeight: 700 }}>
                              {item.title}
                            </span>
                            {s === 'pending' && <span className="badge">WAITING</span>}
                            {s === 'running' && <span className="badge badge-blue">CHECKING…</span>}
                            {s === 'passed' && (
                              <span className="badge badge-emerald">✓ {item.passBadge}</span>
                            )}
                            {s === 'blocked' && (
                              <span className="badge badge-crimson">✕ {item.failBadge}</span>
                            )}
                          </div>
                          <p style={{ fontSize: '12.5px', color: 'var(--text-secondary)' }}>
                            {item.desc}
                          </p>
                        </div>
                      </React.Fragment>
                    );
                  })}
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
                        : 'Run Step 1 above to generate live cryptographic token proof.'}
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
                      Step 1 Complete! Next: Scan the AI Request for Secrets &amp; Rules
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
                <div className="prompt-sim-box">
                  <div style={{ flex: 1 }}>
                    <div
                      style={{
                        fontSize: '11px',
                        fontWeight: 700,
                        color: 'var(--text-muted)',
                        textTransform: 'uppercase',
                        marginBottom: '2px'
                      }}
                    >
                      AI Tool Call Under Inspection
                    </div>
                    <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>
                      Read customer credit history &amp; prepare release recommendation for{' '}
                      {selectedRecord.order_id}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-emerald btn-sm"
                    disabled={animatingHop > 0}
                    onClick={() => runStage2Animated('COMPLIANT_AUDIT')}
                  >
                    <Play size={13} />
                    <span>{stage2Done ? 'Re-Run Step 2' : 'Run Step 2'}</span>
                  </button>
                </div>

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
                            : 'Current role is not permitted to run finance order audits. Request denied.'}
                        </div>
                      </div>
                    </div>
                  )}

                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {([
                    {
                      gate: 1 as const,
                      title: '1. Role Permission Check',
                      desc: 'Verifies the employee’s role is allowed to request a finance order audit.',
                      passBadge: 'ROLE ALLOWED',
                      failBadge: 'ROLE DENIED'
                    },
                    {
                      gate: 2 as const,
                      title: '2. Sensitive Data & Secret Scanner',
                      desc: 'Blocks API keys, passwords, and payment card numbers from leaving the company.',
                      passBadge: 'NO SECRETS FOUND',
                      failBadge: 'SECRET / CARD BLOCKED'
                    },
                    {
                      gate: 3 as const,
                      title: '3. High-Value Escalation Gate',
                      desc: 'Orders above $10,000 cannot be released by AI—only escalated for human approval.',
                      passBadge: 'PASSED',
                      warnBadge: 'HUMAN APPROVAL REQUIRED'
                    }
                  ]).map((item) => {
                    const s = getStage2GateState(item.gate);
                    return (
                      <div key={item.gate} className={`gate-card ${s}`}>
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            marginBottom: '4px'
                          }}
                        >
                          <span style={{ fontSize: '13.5px', fontWeight: 700 }}>{item.title}</span>
                          {s === 'pending' && <span className="badge">WAITING</span>}
                          {s === 'running' && <span className="badge badge-blue">SCANNING…</span>}
                          {s === 'passed' && (
                            <span className="badge badge-emerald">✓ {item.passBadge}</span>
                          )}
                          {s === 'blocked' && (
                            <span className="badge badge-crimson">✕ {item.failBadge}</span>
                          )}
                          {s === 'warning' && (
                            <span className="badge badge-amber">⚠ {item.warnBadge}</span>
                          )}
                        </div>
                        <p style={{ fontSize: '12.5px', color: 'var(--text-secondary)' }}>
                          {item.desc}
                        </p>
                      </div>
                    );
                  })}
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
                        : 'Run Step 2 above to inspect the live MCP policy payload.'}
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
                                disabled={isAiThinking}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  runStage3AiReview(rec.order_id, false);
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
                  className={`gate-card ${
                    isAiThinking
                      ? 'running'
                      : selectedRecord.ai_justification
                        ? 'warning'
                        : 'pending'
                  }`}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginBottom: '6px'
                    }}
                  >
                    <span
                      style={{
                        fontSize: '13px',
                        fontWeight: 700,
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px'
                      }}
                    >
                      <Sparkles size={14} color="#d97706" />
                      <span>AI Risk Recommendation ({selectedRecord.order_id})</span>
                    </span>
                    <span className="badge badge-amber">
                      {isAiThinking ? 'ANALYZING…' : 'ADVISORY ONLY — CANNOT APPROVE'}
                    </span>
                  </div>
                  <p style={{ fontSize: '12.5px', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
                    {isAiThinking
                      ? 'Evaluating customer payment history and exposure limits...'
                      : selectedRecord.ai_justification ||
                        'Click "Ask AI" on any order above to generate a credit risk summary.'}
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
                        : 'Click "Ask AI" above to inspect the signed AWS Bedrock request.'}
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
                        <ShieldAlert
                          size={15}
                          color="#dc2626"
                          style={{ flexShrink: 0, marginTop: '2px' }}
                        />
                      ) : isWarn ? (
                        <AlertTriangle
                          size={15}
                          color="#d97706"
                          style={{ flexShrink: 0, marginTop: '2px' }}
                        />
                      ) : (
                        <ShieldCheck
                          size={15}
                          color="#059669"
                          style={{ flexShrink: 0, marginTop: '2px' }}
                        />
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
