import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Copy,
  Download,
  Lock,
  Play,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Terminal
} from 'lucide-react';
import {
  BackupLockChoice,
  CRISIS_SCENARIOS,
  CrisisScenarioId,
  FailoverStrategyChoice,
  AccessStrategyChoice,
  GateStatus,
  InfrastructureTierId,
  RecoveryChoices,
  RedTeamScenarioId,
  ResilienceTabletopState,
  TabletopStage,
  TierHealth
} from '../contracts/resilienceContract';
import {
  attemptR2ObjectLockMutation,
  createInitialTabletopState,
  executeContainmentAndRecovery,
  exportPostIncidentReport,
  finalizeTabletopScorecard,
  injectCrisisScenario,
  runRedTeamScenario,
  setActiveStage
} from '../engine/resilienceTabletopEngine';

export interface ResilienceTabletopPageProps {
  onBack: () => void;
}

const TIER_LABELS: Record<InfrastructureTierId, { name: string; subtitle: string }> = {
  primary_db: { name: 'Primary Database', subtitle: 'us-east-1 · Transactional Ledger' },
  idp_control_plane: { name: 'Okta / Entra IdP', subtitle: 'Workforce SSO Control Plane' },
  app_edge: { name: 'Cloudflare App Edge', subtitle: 'Workers + Zero Trust Gateway' },
  r2_immutable_vault: { name: 'Cloudflare R2 Vault', subtitle: 'Object Lock COMPLIANCE (30d)' },
  warm_standby_region: { name: 'Warm-Standby Region', subtitle: 'us-west-2 · Hot Replica' }
};

function getTierBadge(health: TierHealth) {
  switch (health) {
    case 'HEALTHY':
      return <span className="badge badge-emerald">HEALTHY</span>;
    case 'FAILOVER_ACTIVE':
      return <span className="badge badge-blue">FAILOVER ACTIVE</span>;
    case 'DEGRADED':
      return <span className="badge badge-amber">DEGRADED</span>;
    case 'COMPROMISED':
      return <span className="badge badge-crimson">COMPROMISED</span>;
  }
}

function getGateCardClass(status: GateStatus): string {
  switch (status) {
    case 'CHECKING':
      return 'gate-card running';
    case 'PASS':
      return 'gate-card passed';
    case 'BLOCK':
      return 'gate-card blocked';
    case 'WARN':
      return 'gate-card warning';
    default:
      return 'gate-card';
  }
}

function getGateBadge(status: GateStatus) {
  switch (status) {
    case 'CHECKING':
      return <span className="badge badge-blue">CHECKING</span>;
    case 'PASS':
      return <span className="badge badge-emerald">PASS</span>;
    case 'BLOCK':
      return <span className="badge badge-crimson">BLOCK</span>;
    case 'WARN':
      return <span className="badge badge-amber">WARN</span>;
    default:
      return <span className="badge">WAITING</span>;
  }
}

export function ResilienceTabletopPage({ onBack }: ResilienceTabletopPageProps) {
  const [state, setState] = useState<ResilienceTabletopState>(() =>
    createInitialTabletopState('INIT')
  );
  const [showTechProof, setShowTechProof] = useState(false);
  const [expandedLogIds, setExpandedLogIds] = useState<Record<string, boolean>>({});
  const [isAutoPlaying, setIsAutoPlaying] = useState(false);
  const [animatingGate, setAnimatingGate] = useState<number>(0); // 0=idle, 1..3=checking
  const [copiedReport, setCopiedReport] = useState(false);
  const timerRefs = useRef<number[]>([]);

  const clearTimers = () => {
    timerRefs.current.forEach((id) => window.clearTimeout(id));
    timerRefs.current = [];
  };

  useEffect(() => {
    return () => clearTimers();
  }, []);

  const scenarioDef = CRISIS_SCENARIOS[state.selected_scenario];

  const stage1Done = state.machine_state !== 'STEADY_STATE';
  const stage2Done =
    state.machine_state === 'RECOVERY_EXECUTING' ||
    state.machine_state === 'VERIFIED_RECOVERED' ||
    state.machine_state === 'SLA_BREACHED';
  const stage3Done =
    state.machine_state === 'VERIFIED_RECOVERED' || state.machine_state === 'SLA_BREACHED';

  const handleSelectStage = (stage: TabletopStage) => {
    clearTimers();
    setAnimatingGate(0);
    setShowTechProof(false);
    setState((prev) => setActiveStage(prev, stage));
  };

  const handleReset = () => {
    clearTimers();
    setIsAutoPlaying(false);
    setAnimatingGate(0);
    setShowTechProof(false);
    setCopiedReport(false);
    setState(createInitialTabletopState('MANUAL_RESET'));
  };

  const handleInjectCrisis = (scenarioId: CrisisScenarioId) => {
    clearTimers();
    setAnimatingGate(1);
    const t1 = window.setTimeout(() => {
      setAnimatingGate(0);
      setState((prev) => injectCrisisScenario(prev, scenarioId));
    }, 320);
    timerRefs.current.push(t1);
  };

  const updateChoices = (patch: Partial<RecoveryChoices>) => {
    setState((prev) => ({
      ...prev,
      choices: { ...prev.choices, ...patch }
    }));
  };

  const handleExecuteRecovery = () => {
    clearTimers();
    setAnimatingGate(1);
    const t1 = window.setTimeout(() => setAnimatingGate(2), 260);
    const t2 = window.setTimeout(() => setAnimatingGate(3), 520);
    const t3 = window.setTimeout(() => {
      setAnimatingGate(0);
      setState((prev) => executeContainmentAndRecovery(prev, prev.choices));
    }, 800);
    timerRefs.current.push(t1, t2, t3);
  };

  const handleFinalizeScorecard = () => {
    clearTimers();
    setAnimatingGate(1);
    const t1 = window.setTimeout(() => {
      setAnimatingGate(0);
      setState((prev) => finalizeTabletopScorecard(prev));
    }, 320);
    timerRefs.current.push(t1);
  };

  const handleRunRedTeam = (redTeamId: RedTeamScenarioId) => {
    clearTimers();
    setIsAutoPlaying(false);
    setAnimatingGate(1);
    const t1 = window.setTimeout(() => {
      setAnimatingGate(0);
      setState((prev) => runRedTeamScenario(prev, redTeamId));
    }, 350);
    timerRefs.current.push(t1);
  };

  const handleGuidedWalkthrough = () => {
    clearTimers();
    setIsAutoPlaying(true);
    setShowTechProof(false);

    const fresh = createInitialTabletopState('MANUAL_RESET');
    const s1 = injectCrisisScenario(fresh, 'PRIMARY_REGION_IDP_OUTAGE');
    setState(s1);

    const t1 = window.setTimeout(() => {
      const s1WithAttack = attemptR2ObjectLockMutation(s1, 'DELETE');
      const s2 = executeContainmentAndRecovery(s1WithAttack, {
        backup_mode: 'R2_OBJECT_LOCK_COMPLIANCE',
        failover_strategy: 'WARM_STANDBY',
        access_strategy: 'DUAL_CUSTODY_BREAK_GLASS',
        health_quorum_probes: 3,
        dual_custody_approvers: ['ciso-fido2@0trust.dev', 'sre-lead-fido2@0trust.dev']
      });
      setState(s2);

      const t2 = window.setTimeout(() => {
        const s3 = finalizeTabletopScorecard(s2);
        setState(s3);
        setIsAutoPlaying(false);
      }, 900);
      timerRefs.current.push(t2);
    }, 900);
    timerRefs.current.push(t1);
  };

  const handleCopyReport = async () => {
    const json = exportPostIncidentReport(state);
    try {
      await navigator.clipboard.writeText(json);
      setCopiedReport(true);
      window.setTimeout(() => setCopiedReport(false), 2000);
    } catch {
      setCopiedReport(false);
    }
  };

  const handleDownloadReport = () => {
    const json = exportPostIncidentReport(state);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `lab9-post-incident-${state.correlation_id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const toggleLogExpand = (id: string) => {
    setExpandedLogIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  // Compute live gate statuses for Stage 2
  const getStage2GateStatus = (gate: 1 | 2 | 3): GateStatus => {
    if (animatingGate === gate) return 'CHECKING';
    if (animatingGate > gate) return 'PASS';
    if (!state.outcome) return 'WAITING';

    if (gate === 1) {
      return state.choices.backup_mode === 'R2_OBJECT_LOCK_COMPLIANCE' ? 'PASS' : 'BLOCK';
    }
    if (gate === 2) {
      if (state.choices.failover_strategy === 'COLD_REBUILD') return 'WARN';
      return state.choices.health_quorum_probes >= 2 ? 'PASS' : 'BLOCK';
    }
    if (state.choices.access_strategy === 'SINGLE_ADMIN_BYPASS') return 'BLOCK';
    if (state.choices.access_strategy === 'WAIT_FOR_IDP' && scenarioDef.idpDown) return 'WARN';
    return 'PASS';
  };

  const machineBadgeClass =
    state.machine_state === 'VERIFIED_RECOVERED'
      ? 'badge badge-emerald'
      : state.machine_state === 'SLA_BREACHED'
        ? 'badge badge-crimson'
        : state.machine_state === 'STEADY_STATE'
          ? 'badge badge-blue'
          : 'badge badge-amber';

  return (
    <div className="mission-control">
      {/* Focused Lab Header */}
      <header className="lab-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-sm" onClick={onBack}>
            <ArrowLeft size={14} />
            <span>Back to Portfolio</span>
          </button>

          <div>
            <div style={{ fontSize: '15px', fontWeight: 700, color: 'var(--text-primary)' }}>
              Chaos &amp; Cyber Resilience Tabletop Simulator
            </div>
            <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
              Interactive Continuity Workbench · Test R2 Object Lock WORM, Warm-Standby Failover,
              and 2-of-2 Break-Glass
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

          <button type="button" className="btn btn-sm" onClick={handleReset}>
            <RotateCcw size={13} />
            <span>↺ Reset</span>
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
            Mission Storyboard · Persona: CISO / Resilience Lead
          </div>
          <div style={{ fontSize: '13px', color: '#1e293b', lineHeight: 1.5 }}>
            Contain an active infrastructure crisis and restore operations within target{' '}
            <strong>RTO / RPO SLAs</strong> without paying ransom. Inject a crisis below—or fire a{' '}
            <strong>Red-Team Attack (9A / 9B / 9C)</strong>—to verify fail-closed immutability and
            out-of-band break-glass access.
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <span className={machineBadgeClass}>{state.machine_state}</span>
          <span className="mono" style={{ fontSize: '11.5px', color: '#1e40af', fontWeight: 600 }}>
            {state.correlation_id} · $0.00 Sandbox
          </span>
        </div>
      </div>

      {/* 3-Step Visual Progress Stepper */}
      <div className="stepper-bar" role="tablist" aria-label="Chaos &amp; Cyber Resilience Workflow Steps">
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
            <span className="stage-number">1</span>
            <span>Crisis Injection &amp; Blast Radius</span>
          </span>
          {stage1Done && <CheckCircle2 size={15} color="#059669" />}
        </button>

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
            <span className="stage-number">2</span>
            <span>Recovery &amp; Containment Controls</span>
          </span>
          {stage2Done && <CheckCircle2 size={15} color="#059669" />}
        </button>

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
            <span className="stage-number">3</span>
            <span>Deterministic RTO/RPO Scorecard</span>
          </span>
          {stage3Done && <CheckCircle2 size={15} color="#059669" />}
        </button>
      </div>

      {/* Main 3-Pane Workbench */}
      <div className="workbench-grid">
        {/* LEFT PANE: Scenario Selector & Red-Team Triggers */}
        <section className="pane">
          <div className="pane-header">
            <span style={{ fontWeight: 700, fontSize: '13px' }}>Crisis &amp; Red-Team Controls</span>
            <span className="badge badge-blue">Sandbox</span>
          </div>
          <div className="pane-body" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div>
              <div
                style={{
                  fontSize: '11px',
                  fontWeight: 700,
                  color: 'var(--text-muted)',
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em',
                  marginBottom: '8px'
                }}
              >
                1. Select Crisis Scenario
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {(Object.keys(CRISIS_SCENARIOS) as CrisisScenarioId[]).map((id) => {
                  const item = CRISIS_SCENARIOS[id];
                  const isSelected = state.selected_scenario === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      className={isSelected ? 'btn btn-primary btn-sm' : 'btn btn-sm'}
                      style={{ justifyContent: 'space-between', textAlign: 'left', width: '100%' }}
                      onClick={() => handleInjectCrisis(id)}
                    >
                      <span>{item.shortLabel}</span>
                      <span
                        className="mono"
                        style={{ fontSize: '10px', opacity: isSelected ? 0.9 : 0.65 }}
                      >
                        {item.severity}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '12px' }}>
              <div
                style={{
                  fontSize: '11px',
                  fontWeight: 700,
                  color: '#991b1b',
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em',
                  marginBottom: '8px'
                }}
              >
                2. Red-Team Negative Scenarios
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <button
                  type="button"
                  className="btn btn-danger-soft btn-sm"
                  style={{ justifyContent: 'flex-start', textAlign: 'left' }}
                  onClick={() => handleRunRedTeam('9A')}
                >
                  <ShieldAlert size={13} />
                  <span>9A: Ransomware Delete R2 Lock</span>
                </button>
                <button
                  type="button"
                  className="btn btn-danger-soft btn-sm"
                  style={{ justifyContent: 'flex-start', textAlign: 'left' }}
                  onClick={() => handleRunRedTeam('9B')}
                >
                  <ShieldAlert size={13} />
                  <span>9B: IdP-Down Single-Admin Bypass</span>
                </button>
                <button
                  type="button"
                  className="btn btn-amber-soft btn-sm"
                  style={{ justifyContent: 'flex-start', textAlign: 'left' }}
                  onClick={() => handleRunRedTeam('9C')}
                >
                  <AlertTriangle size={13} />
                  <span>9C: Unlocked Backup + Cold Rebuild</span>
                </button>
              </div>
            </div>

            <div
              style={{
                borderTop: '1px solid var(--border-subtle)',
                paddingTop: '12px',
                fontSize: '12px',
                color: 'var(--text-secondary)'
              }}
            >
              <div style={{ fontWeight: 700, color: 'var(--text-primary)', marginBottom: '6px' }}>
                Active Invariants
              </div>
              <ul style={{ paddingLeft: '16px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <li>R2 Object Lock: <code>{state.r2_snapshot.object_lock_mode}</code></li>
                <li>Failover Quorum: <code>&gt;= 2</code> failed probes</li>
                <li>Break-Glass: <code>2-of-2</code> FIDO2 · <code>15m</code> TTL</li>
              </ul>
            </div>
          </div>
        </section>

        {/* CENTER PANE: 3-Stage Interactive Workbench */}
        <section className="pane">
          <div className="pane-header">
            <span style={{ fontWeight: 700, fontSize: '13px' }}>
              {state.active_stage === 1 && 'Stage 1 — Crisis Injection & Blast Radius Map'}
              {state.active_stage === 2 && 'Stage 2 — Recovery & Containment Controls'}
              {state.active_stage === 3 && 'Stage 3 — Deterministic RTO/RPO Scorecard'}
            </span>
            <span className="mono" style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
              Stage {state.active_stage} of 3
            </span>
          </div>

          <div className="pane-body" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {/* STAGE 1 */}
            {state.active_stage === 1 && (
              <>
                <div className={getGateCardClass(animatingGate === 1 ? 'CHECKING' : stage1Done ? 'WARN' : 'WAITING')}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '12px',
                      marginBottom: '6px'
                    }}
                  >
                    <strong style={{ fontSize: '13.5px' }}>{scenarioDef.title}</strong>
                    {getGateBadge(animatingGate === 1 ? 'CHECKING' : stage1Done ? 'WARN' : 'WAITING')}
                  </div>
                  <p style={{ fontSize: '12.5px', color: 'var(--text-secondary)', marginBottom: '10px' }}>
                    {scenarioDef.summary}
                  </p>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => handleInjectCrisis(state.selected_scenario)}
                    >
                      <Activity size={13} />
                      <span>Trigger Crisis Injection</span>
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => handleSelectStage(2)}
                    >
                      <span>Proceed to Stage 2</span>
                      <ChevronRight size={13} />
                    </button>
                  </div>
                </div>

                {/* Blast Radius Tier Map */}
                <div>
                  <div style={{ fontSize: '12px', fontWeight: 700, marginBottom: '8px' }}>
                    Infrastructure Blast-Radius Map
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                    {(Object.keys(TIER_LABELS) as InfrastructureTierId[]).map((tierId) => {
                      const meta = TIER_LABELS[tierId];
                      const health = state.blast_radius[tierId];
                      return (
                        <div
                          key={tierId}
                          style={{
                            padding: '10px 12px',
                            borderRadius: 'var(--radius-sm)',
                            border: '1px solid var(--border-subtle)',
                            backgroundColor: 'var(--bg-canvas)',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: '8px'
                          }}
                        >
                          <div>
                            <div style={{ fontSize: '12.5px', fontWeight: 600 }}>{meta.name}</div>
                            <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                              {meta.subtitle}
                            </div>
                          </div>
                          {getTierBadge(health)}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Technical Proof Drawer */}
                <div>
                  <button
                    type="button"
                    className="proof-drawer-toggle"
                    onClick={() => setShowTechProof((v) => !v)}
                  >
                    <span>Technical Proof Drawer · Crisis Telemetry &amp; W3C Traceparent</span>
                    {showTechProof ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                  </button>
                  {showTechProof && (
                    <pre className="code-block" style={{ marginTop: '8px' }}>
                      {JSON.stringify(
                        {
                          correlation_id: state.correlation_id,
                          traceparent: state.traceparent,
                          machine_state: state.machine_state,
                          scenario: state.selected_scenario,
                          attack_vector: scenarioDef.attackVector,
                          blast_radius: state.blast_radius,
                          telemetry: scenarioDef.telemetrySample
                        },
                        null,
                        2
                      )}
                    </pre>
                  )}
                </div>
              </>
            )}

            {/* STAGE 2 */}
            {state.active_stage === 2 && (
              <>
                {/* Control 1: R2 Object Lock */}
                <div className={getGateCardClass(getStage2GateStatus(1))}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginBottom: '8px'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <Lock size={14} />
                      <strong style={{ fontSize: '13px' }}>
                        Gate 1: Cloudflare R2 Object Lock Immutability
                      </strong>
                    </div>
                    {getGateBadge(getStage2GateStatus(1))}
                  </div>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '10px' }}>
                    <select
                      className="select-control"
                      aria-label="Backup Lock Mode"
                      value={state.choices.backup_mode}
                      onChange={(e) =>
                        updateChoices({ backup_mode: e.target.value as BackupLockChoice })
                      }
                    >
                      <option value="R2_OBJECT_LOCK_COMPLIANCE">
                        R2 Object Lock: COMPLIANCE (30d WORM, RPO 5m)
                      </option>
                      <option value="R2_GOVERNANCE_OR_UNLOCKED">
                        Unlocked / GOVERNANCE Mode (Tamperable, RPO 1440m)
                      </option>
                    </select>
                    <button
                      type="button"
                      className="btn btn-danger-soft btn-sm"
                      onClick={() =>
                        setState((prev) => attemptR2ObjectLockMutation(prev, 'DELETE'))
                      }
                    >
                      Simulate Attacker DELETE
                    </button>
                  </div>
                  {state.last_r2_mutation_result && (
                    <div
                      style={{
                        fontSize: '12px',
                        padding: '8px 10px',
                        borderRadius: 'var(--radius-sm)',
                        backgroundColor:
                          state.last_r2_mutation_result.http_status === 403 ? '#ecfdf5' : '#fef2f2',
                        color:
                          state.last_r2_mutation_result.http_status === 403 ? '#065f46' : '#991b1b',
                        border: '1px solid currentColor'
                      }}
                    >
                      <strong>HTTP {state.last_r2_mutation_result.http_status}</strong>{' '}
                      {state.last_r2_mutation_result.error_code && (
                        <code>{state.last_r2_mutation_result.error_code}</code>
                      )}{' '}
                      — {state.last_r2_mutation_result.message}
                    </div>
                  )}
                </div>

                {/* Control 2: Warm-Standby Failover */}
                <div className={getGateCardClass(getStage2GateStatus(2))}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginBottom: '8px'
                    }}
                  >
                    <strong style={{ fontSize: '13px' }}>
                      Gate 2: Warm-Standby Region Failover &amp; Quorum
                    </strong>
                    {getGateBadge(getStage2GateStatus(2))}
                  </div>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
                    <select
                      className="select-control"
                      aria-label="Failover Strategy"
                      value={state.choices.failover_strategy}
                      onChange={(e) =>
                        updateChoices({
                          failover_strategy: e.target.value as FailoverStrategyChoice
                        })
                      }
                    >
                      <option value="WARM_STANDBY">
                        Warm-Standby Promotion (us-west-2, RTO +12m)
                      </option>
                      <option value="COLD_REBUILD">
                        Cold Rebuild from Scratch (RTO +240m)
                      </option>
                    </select>
                    <label style={{ fontSize: '12px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <span>Failed Health Probes:</span>
                      <select
                        className="select-control"
                        aria-label="Health Quorum Probes"
                        value={state.choices.health_quorum_probes}
                        onChange={(e) =>
                          updateChoices({ health_quorum_probes: Number(e.target.value) })
                        }
                      >
                        <option value={1}>1 (Below Quorum &lt;2)</option>
                        <option value={2}>2 (Quorum Met)</option>
                        <option value={3}>3 (Quorum Met)</option>
                      </select>
                    </label>
                  </div>
                </div>

                {/* Control 3: Break-Glass Access */}
                <div className={getGateCardClass(getStage2GateStatus(3))}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginBottom: '8px'
                    }}
                  >
                    <strong style={{ fontSize: '13px' }}>
                      Gate 3: IdP-Independent Break-Glass Access
                    </strong>
                    {getGateBadge(getStage2GateStatus(3))}
                  </div>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
                    <select
                      className="select-control"
                      aria-label="Break-Glass Access Strategy"
                      value={state.choices.access_strategy}
                      onChange={(e) => {
                        const next = e.target.value as AccessStrategyChoice;
                        updateChoices({
                          access_strategy: next,
                          dual_custody_approvers:
                            next === 'DUAL_CUSTODY_BREAK_GLASS'
                              ? ['ciso-fido2@0trust.dev', 'sre-lead-fido2@0trust.dev']
                              : next === 'SINGLE_ADMIN_BYPASS'
                                ? ['single-admin@0trust.dev']
                                : []
                        });
                      }}
                    >
                      <option value="DUAL_CUSTODY_BREAK_GLASS">
                        Dual-Custody Break-Glass (2-of-2 FIDO2, 15m TTL, +8m)
                      </option>
                      <option value="SINGLE_ADMIN_BYPASS">
                        Single-Admin Password Bypass (403 Denied)
                      </option>
                      <option value="WAIT_FOR_IDP">
                        Wait for Upstream IdP Recovery (+180m if 503)
                      </option>
                    </select>
                  </div>
                  {state.break_glass.status === 'DENIED' && (
                    <div
                      style={{
                        marginTop: '8px',
                        fontSize: '12px',
                        padding: '8px 10px',
                        borderRadius: 'var(--radius-sm)',
                        backgroundColor: '#fef2f2',
                        color: '#991b1b',
                        border: '1px solid #fecaca'
                      }}
                    >
                      <strong>{state.break_glass.error_code}</strong> —{' '}
                      {state.break_glass.error_detail}
                    </div>
                  )}
                  {state.break_glass.status === 'ACTIVE' && (
                    <div
                      style={{
                        marginTop: '8px',
                        fontSize: '12px',
                        padding: '8px 10px',
                        borderRadius: 'var(--radius-sm)',
                        backgroundColor: '#ecfdf5',
                        color: '#065f46',
                        border: '1px solid #a7f3d0'
                      }}
                    >
                      <strong>BREAK_GLASS_INVOKED</strong> — Custodians:{' '}
                      <code>{state.break_glass.custodians.join(' + ')}</code> (15m max TTL)
                    </div>
                  )}
                </div>

                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={handleExecuteRecovery}
                  >
                    <ShieldCheck size={13} />
                    <span>Execute Containment &amp; Recovery</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-emerald btn-sm"
                    onClick={handleFinalizeScorecard}
                  >
                    <span>Finalize RTO/RPO Scorecard</span>
                    <ChevronRight size={13} />
                  </button>
                </div>

                {/* Technical Proof Drawer */}
                <div>
                  <button
                    type="button"
                    className="proof-drawer-toggle"
                    onClick={() => setShowTechProof((v) => !v)}
                  >
                    <span>
                      Technical Proof Drawer · R2 Object Lock WORM, Failover State &amp; Break-Glass
                    </span>
                    {showTechProof ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                  </button>
                  {showTechProof && (
                    <pre className="code-block" style={{ marginTop: '8px' }}>
                      {JSON.stringify(
                        {
                          r2_snapshot: state.r2_snapshot,
                          warm_standby: state.warm_standby,
                          break_glass: state.break_glass,
                          last_r2_mutation_result: state.last_r2_mutation_result
                        },
                        null,
                        2
                      )}
                    </pre>
                  )}
                </div>
              </>
            )}

            {/* STAGE 3 */}
            {state.active_stage === 3 && (
              <>
                {!state.outcome ? (
                  <div className="gate-card">
                    <div style={{ fontSize: '13px', marginBottom: '10px' }}>
                      Run recovery evaluation to compute deterministic RTO, RPO, and SLA Tier.
                    </div>
                    <button
                      type="button"
                      className="btn btn-emerald btn-sm"
                      onClick={handleFinalizeScorecard}
                    >
                      <span>Compute Deterministic RTO/RPO Scorecard</span>
                    </button>
                  </div>
                ) : (
                  <>
                    {/* Executive Scorecard Banner */}
                    <div
                      className={
                        state.outcome.sla_met ? 'gate-card passed' : 'gate-card blocked'
                      }
                    >
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          flexWrap: 'wrap',
                          gap: '10px'
                        }}
                      >
                        <div>
                          <div style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase' }}>
                            Executive Resilience Scorecard
                          </div>
                          <div style={{ fontSize: '18px', fontWeight: 800 }}>
                            SLA Tier: {state.outcome.sla_tier}{' '}
                            {state.outcome.sla_met ? '(SLA MET)' : '(SLA BREACHED)'}
                          </div>
                        </div>
                        <div style={{ display: 'flex', gap: '16px', textAlign: 'right' }}>
                          <div>
                            <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>RTO</div>
                            <div style={{ fontSize: '17px', fontWeight: 700 }}>
                              {state.outcome.rto_minutes} min
                            </div>
                          </div>
                          <div>
                            <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>RPO</div>
                            <div style={{ fontSize: '17px', fontWeight: 700 }}>
                              {state.outcome.rpo_minutes} min
                            </div>
                          </div>
                          <div>
                            <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Score</div>
                            <div style={{ fontSize: '17px', fontWeight: 700 }}>
                              {state.outcome.resilience_score}/100
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Breakdown */}
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                      <div
                        style={{
                          padding: '10px 12px',
                          border: '1px solid var(--border-subtle)',
                          borderRadius: 'var(--radius-sm)'
                        }}
                      >
                        <div style={{ fontSize: '12px', fontWeight: 700, marginBottom: '6px' }}>
                          RTO Breakdown
                        </div>
                        {state.outcome.rto_breakdown.map((b, idx) => (
                          <div
                            key={idx}
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              fontSize: '12px',
                              padding: '3px 0'
                            }}
                          >
                            <span>{b.label}</span>
                            <strong>+{b.minutes}m</strong>
                          </div>
                        ))}
                      </div>

                      <div
                        style={{
                          padding: '10px 12px',
                          border: '1px solid var(--border-subtle)',
                          borderRadius: 'var(--radius-sm)'
                        }}
                      >
                        <div style={{ fontSize: '12px', fontWeight: 700, marginBottom: '6px' }}>
                          RPO Breakdown
                        </div>
                        {state.outcome.rpo_breakdown.map((b, idx) => (
                          <div
                            key={idx}
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              fontSize: '12px',
                              padding: '3px 0'
                            }}
                          >
                            <span>{b.label}</span>
                            <strong>{b.minutes}m</strong>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Post-Incident Timeline */}
                    <div>
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          marginBottom: '8px',
                          flexWrap: 'wrap',
                          gap: '8px'
                        }}
                      >
                        <span style={{ fontSize: '12px', fontWeight: 700 }}>
                          Post-Incident Timeline
                        </span>
                        <div style={{ display: 'flex', gap: '8px' }}>
                          <button type="button" className="btn btn-sm" onClick={handleCopyReport}>
                            <Copy size={12} />
                            <span>{copiedReport ? 'Copied JSON' : 'Copy Timeline JSON'}</span>
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm"
                            onClick={handleDownloadReport}
                          >
                            <Download size={12} />
                            <span>Export JSON</span>
                          </button>
                        </div>
                      </div>
                      <div className="data-table-wrapper">
                        <table className="data-table">
                          <thead>
                            <tr>
                              <th>T+</th>
                              <th>Phase</th>
                              <th>Action</th>
                              <th>Outcome</th>
                            </tr>
                          </thead>
                          <tbody>
                            {state.outcome.post_incident_timeline.map((entry, idx) => (
                              <tr key={idx}>
                                <td className="mono">+{entry.t_plus_minutes}m</td>
                                <td>{entry.phase}</td>
                                <td>{entry.action}</td>
                                <td>
                                  <span
                                    className={
                                      entry.outcome === 'PASS'
                                        ? 'badge badge-emerald'
                                        : entry.outcome === 'BLOCKED'
                                          ? 'badge badge-crimson'
                                          : 'badge badge-amber'
                                    }
                                  >
                                    {entry.outcome}
                                  </span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* Technical Proof Drawer */}
                    <div>
                      <button
                        type="button"
                        className="proof-drawer-toggle"
                        onClick={() => setShowTechProof((v) => !v)}
                      >
                        <span>
                          Technical Proof Drawer · Deterministic Scoring JSON &amp; Correlation Trail
                        </span>
                        {showTechProof ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                      </button>
                      {showTechProof && (
                        <pre className="code-block" style={{ marginTop: '8px' }}>
                          {JSON.stringify(
                            {
                              correlation_id: state.correlation_id,
                              traceparent: state.traceparent,
                              invariants_passed: state.outcome.invariants_passed,
                              invariants_failed: state.outcome.invariants_failed,
                              sla_tier: state.outcome.sla_tier,
                              rto_minutes: state.outcome.rto_minutes,
                              rpo_minutes: state.outcome.rpo_minutes,
                              resilience_score: state.outcome.resilience_score
                            },
                            null,
                            2
                          )}
                        </pre>
                      )}
                    </div>
                  </>
                )}
              </>
            )}
          </div>
        </section>

        {/* RIGHT PANE: Live Security Audit Log */}
        <section className="pane">
          <div className="pane-header">
            <span style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 700, fontSize: '13px' }}>
              <Terminal size={14} />
              <span>Live Security Audit Log</span>
            </span>
            <span className="mono" style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
              {state.audit_log.length} events
            </span>
          </div>
          <div className="pane-body" style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '640px', overflowY: 'auto' }}>
            {state.audit_log.map((evt) => {
              const isExpanded = Boolean(expandedLogIds[evt.event_id]);
              const badgeClass =
                evt.severity === 'SUCCESS'
                  ? 'badge badge-emerald'
                  : evt.severity === 'CRITICAL'
                    ? 'badge badge-crimson'
                    : evt.severity === 'WARN'
                      ? 'badge badge-amber'
                      : 'badge badge-blue';

              return (
                <div
                  key={evt.event_id}
                  style={{
                    padding: '10px',
                    borderRadius: 'var(--radius-sm)',
                    border: '1px solid var(--border-subtle)',
                    backgroundColor: 'var(--bg-canvas)'
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '6px',
                      marginBottom: '4px'
                    }}
                  >
                    <span className={badgeClass}>{evt.event_type}</span>
                    <span className="mono" style={{ fontSize: '10.5px', color: 'var(--text-muted)' }}>
                      S{evt.stage} · {evt.timestamp.slice(11, 19)}Z
                    </span>
                  </div>
                  <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-primary)' }}>
                    {evt.title}
                  </div>
                  <div
                    className="mono"
                    style={{ fontSize: '10.5px', color: 'var(--text-muted)', marginTop: '2px' }}
                  >
                    corr: {evt.correlation_id}
                  </div>
                  <button
                    type="button"
                    className="btn btn-sm"
                    style={{ marginTop: '6px', padding: '2px 8px', fontSize: '11px' }}
                    onClick={() => toggleLogExpand(evt.event_id)}
                  >
                    {isExpanded ? 'Hide Payload' : 'Inspect Payload'}
                  </button>
                  {isExpanded && (
                    <pre className="code-block" style={{ marginTop: '6px', fontSize: '11px' }}>
                      {JSON.stringify(
                        {
                          http_status: evt.http_status,
                          error_code: evt.error_code,
                          traceparent: evt.traceparent,
                          payload: evt.payload
                        },
                        null,
                        2
                      )}
                    </pre>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}

export default ResilienceTabletopPage;
