import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  FileLock2,
  KeyRound,
  Loader2,
  Lock,
  Play,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Trash2
} from 'lucide-react';
import {
  DataByokAuditEvent,
  DecryptVerificationResult,
  DlpEvaluationResult,
  EncryptedEnvelopeRecord,
  GateVisualState,
  LAB7_DLP_RULES,
  LAB7_SAMPLE_PRESETS,
  Lab7Stage,
  TenantKeyState
} from '../contracts/dataByokContract';
import {
  createTraceContext,
  decryptEnvelopeWithWebCrypto,
  encryptEnvelopeWithWebCrypto,
  evaluateEdgeDlp,
  getTokenVaultSnapshot,
  provisionTenantKek,
  resetDataByokEngine,
  revokeTenantKek
} from '../engine/dataByokEngine';

export interface DataByokPageProps {
  onBack: () => void;
}

const TENANT_ID = 'tenant-apac-01';
const FOREIGN_TENANT_ID = 'tenant-emea-99';

function getGateBadge(state: GateVisualState) {
  switch (state) {
    case 'running':
      return <span className="badge badge-blue">CHECKING</span>;
    case 'passed':
      return <span className="badge badge-emerald">PASS</span>;
    case 'blocked':
      return <span className="badge badge-crimson">BLOCK</span>;
    case 'warning':
      return <span className="badge badge-amber">WARNING</span>;
    default:
      return <span className="badge badge-slate">WAITING</span>;
  }
}

function getAuditSeverityBadge(severity: DataByokAuditEvent['severity']) {
  switch (severity) {
    case 'SUCCESS':
      return <span className="badge badge-emerald">SUCCESS</span>;
    case 'CRITICAL':
      return <span className="badge badge-crimson">CRITICAL</span>;
    case 'WARN':
      return <span className="badge badge-amber">WARN</span>;
    default:
      return <span className="badge badge-blue">INFO</span>;
  }
}

function truncateMiddle(value: string, head = 18, tail = 12): string {
  if (value.length <= head + tail + 3) return value;
  return `${value.slice(0, head)}...${value.slice(-tail)}`;
}

export function DataByokPage({ onBack }: DataByokPageProps) {
  const [activeStage, setActiveStage] = useState<Lab7Stage>(1);
  const [selectedPresetId, setSelectedPresetId] = useState<string>(LAB7_SAMPLE_PRESETS[0].id);
  const [payloadDraft, setPayloadDraft] = useState<Record<string, string>>({
    ...LAB7_SAMPLE_PRESETS[0].payload
  });
  const [traceCtx, setTraceCtx] = useState(() => createTraceContext());
  const [tenantKey, setTenantKey] = useState<TenantKeyState | null>(null);
  const [dlpResult, setDlpResult] = useState<DlpEvaluationResult | null>(null);
  const [envelope, setEnvelope] = useState<EncryptedEnvelopeRecord | null>(null);
  const [decryptResult, setDecryptResult] = useState<DecryptVerificationResult | null>(null);
  const [auditLog, setAuditLog] = useState<DataByokAuditEvent[]>([]);

  const [animatingGate, setAnimatingGate] = useState<number>(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState(false);
  const [showTechProof, setShowTechProof] = useState(false);
  const [expandedLogIds, setExpandedLogIds] = useState<Record<string, boolean>>({});
  const timerRefs = useRef<number[]>([]);

  const clearTimers = () => {
    timerRefs.current.forEach((id) => window.clearTimeout(id));
    timerRefs.current = [];
  };

  const appendAudit = (entry: Omit<DataByokAuditEvent, 'id' | 'timestamp'>) => {
    const item: DataByokAuditEvent = {
      ...entry,
      id: `evt-${Date.now()}-${Math.random().toString(16).slice(2, 7)}`,
      timestamp: new Date().toISOString()
    };
    setAuditLog((prev) => [item, ...prev]);
  };

  useEffect(() => {
    let mounted = true;
    provisionTenantKek(TENANT_ID, 1).then((kekState) => {
      if (mounted) {
        setTenantKey(kekState);
      }
    });
    return () => {
      mounted = false;
      clearTimers();
    };
  }, []);

  const handleReset = async () => {
    clearTimers();
    setIsAutoPlaying(false);
    setAnimatingGate(0);
    setShowTechProof(false);
    resetDataByokEngine();

    const freshTrace = createTraceContext();
    const freshKek = await provisionTenantKek(TENANT_ID, 1);

    setTraceCtx(freshTrace);
    setTenantKey(freshKek);
    setActiveStage(1);
    setSelectedPresetId(LAB7_SAMPLE_PRESETS[0].id);
    setPayloadDraft({ ...LAB7_SAMPLE_PRESETS[0].payload });
    setDlpResult(null);
    setEnvelope(null);
    setDecryptResult(null);
    setExpandedLogIds({});
    setAuditLog([
      {
        id: `evt-reset-${Date.now()}`,
        timestamp: new Date().toISOString(),
        stage: 1,
        event_type: 'STATE_RESET',
        severity: 'INFO',
        title: 'Sandbox Reset & Fresh Tenant KEK Provisioned',
        detail: `Ephemeral token vault cleared. Provisioned non-extractable ${freshKek.key_id} (${freshKek.algorithm}-${freshKek.length}).`,
        correlation_id: freshTrace.correlation_id,
        traceparent: freshTrace.traceparent,
        metadata: {
          tenant_id: freshKek.tenant_id,
          key_id: freshKek.key_id,
          extractable: freshKek.extractable
        }
      }
    ]);
  };

  const handleSelectPreset = (presetId: string) => {
    const preset = LAB7_SAMPLE_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setSelectedPresetId(preset.id);
    setPayloadDraft({ ...preset.payload });
  };

  const runStage1Dlp = async (overridePayload?: Record<string, string>) => {
    clearTimers();
    const targetPayload = overridePayload ?? payloadDraft;
    setAnimatingGate(1);

    const t1 = window.setTimeout(() => setAnimatingGate(2), 240);
    const t2 = window.setTimeout(() => setAnimatingGate(3), 480);
    const t3 = window.setTimeout(async () => {
      const result = await evaluateEdgeDlp(
        targetPayload,
        traceCtx.correlation_id,
        traceCtx.traceparent
      );
      setAnimatingGate(0);
      setDlpResult(result);
      setEnvelope(null);
      setDecryptResult(null);

      if (result.status === 'BLOCK') {
        appendAudit({
          stage: 1,
          event_type: 'DLP_SECRET_BLOCKED',
          severity: 'CRITICAL',
          title: 'Edge DLP Blocked Raw Secret Leak (HTTP 403)',
          detail: result.blocked_reason || 'Secret pattern DLP-003 triggered fail-closed block.',
          correlation_id: result.correlation_id,
          traceparent: result.traceparent,
          metadata: {
            http_status: result.http_status,
            findings: result.findings
          }
        });
      } else {
        appendAudit({
          stage: 1,
          event_type: 'DLP_TOKENIZED',
          severity: 'SUCCESS',
          title: `Edge DLP Tokenized ${result.findings.length} Sensitive Fields`,
          detail: 'All PII/PCI values replaced with deterministic SHA-256 pseudonyms before AI/storage.',
          correlation_id: result.correlation_id,
          traceparent: result.traceparent,
          metadata: {
            http_status: result.http_status,
            rules_matched: Array.from(new Set(result.findings.map((f) => f.rule_id))),
            vault_size: getTokenVaultSnapshot().length
          }
        });
      }
    }, 740);

    timerRefs.current.push(t1, t2, t3);
  };

  const runStage2Encrypt = async (sanitizedOverride?: Record<string, string>) => {
    const sourceDlp = sanitizedOverride
      ? null
      : dlpResult && dlpResult.status === 'PASS'
        ? dlpResult
        : null;

    const payloadToEncrypt = sanitizedOverride ?? sourceDlp?.sanitized_payload;
    if (!payloadToEncrypt || !tenantKey) return;

    clearTimers();
    setAnimatingGate(1);

    const t1 = window.setTimeout(() => setAnimatingGate(2), 240);
    const t2 = window.setTimeout(() => setAnimatingGate(3), 480);
    const t3 = window.setTimeout(async () => {
      try {
        const record = await encryptEnvelopeWithWebCrypto(
          payloadToEncrypt,
          sourceDlp?.findings ?? [],
          tenantKey,
          traceCtx.correlation_id,
          traceCtx.traceparent
        );
        setAnimatingGate(0);
        setEnvelope(record);
        setDecryptResult(null);
        appendAudit({
          stage: 2,
          event_type: 'ENVELOPE_ENCRYPTED',
          severity: 'SUCCESS',
          title: `WebCrypto Envelope Encrypted (${record.record_id})`,
          detail: `Ephemeral AES-GCM-256 DEK encrypted payload with 96-bit IV + AAD and was wrapped by non-extractable ${record.key_id}.`,
          correlation_id: record.correlation_id,
          traceparent: record.traceparent,
          metadata: {
            record_id: record.record_id,
            aad: record.aad_text,
            dek_algorithm: record.dek_algorithm,
            kek_algorithm: record.kek_algorithm
          }
        });
      } catch (err) {
        setAnimatingGate(0);
        appendAudit({
          stage: 2,
          event_type: 'CRYPTO_SHRED_VERIFIED',
          severity: 'CRITICAL',
          title: 'Encryption Blocked: Tenant KEK Revoked',
          detail: err instanceof Error ? err.message : 'Active Tenant KEK required.',
          correlation_id: traceCtx.correlation_id,
          traceparent: traceCtx.traceparent,
          metadata: { tenant_id: tenantKey.tenant_id, status: tenantKey.status }
        });
      }
    }, 740);

    timerRefs.current.push(t1, t2, t3);
  };

  const handleRevokeTenantKey = () => {
    if (!tenantKey || tenantKey.status === 'REVOKED') return;
    const revoked = revokeTenantKek(tenantKey);
    setTenantKey(revoked);
    setDecryptResult(null);
    appendAudit({
      stage: 3,
      event_type: 'KEK_REVOKED',
      severity: 'WARN',
      title: `Tenant BYOK Key Revoked (${revoked.key_id})`,
      detail:
        'Non-extractable AES-KW KEK permanently destroyed from memory. All wrapped DEKs are now mathematically unrecoverable.',
      correlation_id: traceCtx.correlation_id,
      traceparent: traceCtx.traceparent,
      metadata: {
        tenant_id: revoked.tenant_id,
        key_id: revoked.key_id,
        revoked_at: revoked.revoked_at
      }
    });
  };

  const runStage3DecryptTest = async (mode: 'NORMAL' | 'CROSS_TENANT' | 'TAMPER') => {
    if (!envelope || !tenantKey) return;
    clearTimers();
    setAnimatingGate(1);

    const t1 = window.setTimeout(() => setAnimatingGate(2), 240);
    const t2 = window.setTimeout(() => setAnimatingGate(3), 480);
    const t3 = window.setTimeout(async () => {
      const res = await decryptEnvelopeWithWebCrypto(
        envelope,
        tenantKey,
        traceCtx.correlation_id,
        traceCtx.traceparent,
        {
          crossTenantId: mode === 'CROSS_TENANT' ? FOREIGN_TENANT_ID : undefined,
          tamperCiphertext: mode === 'TAMPER'
        }
      );
      setAnimatingGate(0);
      setDecryptResult(res);

      if (res.ok) {
        appendAudit({
          stage: 3,
          event_type: 'DECRYPT_SUCCEEDED',
          severity: 'SUCCESS',
          title: `Envelope Decrypted with Active KEK (${envelope.record_id})`,
          detail: 'Tenant KEK unwrapped DEK and AES-GCM authenticated decryption succeeded (tokenized fields only).',
          correlation_id: res.correlation_id,
          traceparent: res.traceparent,
          metadata: { record_id: envelope.record_id, status: res.status }
        });
      } else if (res.status === 'CRYPTO_SHREDDED_KEY_REVOKED') {
        appendAudit({
          stage: 3,
          event_type: 'CRYPTO_SHRED_VERIFIED',
          severity: 'CRITICAL',
          title: 'Crypto-Shredding Verified: CRYPTO_SHREDDED_KEY_REVOKED',
          detail: res.error_detail || 'Unwrap denied; ciphertext is permanently unreadable.',
          correlation_id: res.correlation_id,
          traceparent: res.traceparent,
          metadata: { error_code: res.error_code, record_id: envelope.record_id }
        });
      } else if (res.status === 'TENANT_KEY_MISMATCH') {
        appendAudit({
          stage: 3,
          event_type: 'TENANT_MISMATCH_BLOCKED',
          severity: 'CRITICAL',
          title: 'Scenario 7C Blocked: TENANT_KEY_MISMATCH',
          detail: res.error_detail || 'Foreign tenant KEK cannot unwrap DEK.',
          correlation_id: res.correlation_id,
          traceparent: res.traceparent,
          metadata: {
            error_code: res.error_code,
            attempted_tenant: FOREIGN_TENANT_ID,
            record_tenant: envelope.tenant_id
          }
        });
      } else {
        appendAudit({
          stage: 3,
          event_type: 'INTEGRITY_CHECK_FAILED',
          severity: 'CRITICAL',
          title: 'Tamper Detected: INTEGRITY_CHECK_FAILED',
          detail: res.error_detail || 'AES-GCM authentication tag rejected modified ciphertext.',
          correlation_id: res.correlation_id,
          traceparent: res.traceparent,
          metadata: { error_code: res.error_code, record_id: envelope.record_id }
        });
      }
    }, 740);

    timerRefs.current.push(t1, t2, t3);
  };

  const handleGuidedWalkthrough = async () => {
    clearTimers();
    setIsAutoPlaying(true);
    setShowTechProof(false);

    // Reset to clean state first
    resetDataByokEngine();
    const freshTrace = createTraceContext();
    const freshKek = await provisionTenantKek(TENANT_ID, 1);
    const seedPayload = { ...LAB7_SAMPLE_PRESETS[0].payload };

    setTraceCtx(freshTrace);
    setTenantKey(freshKek);
    setSelectedPresetId(LAB7_SAMPLE_PRESETS[0].id);
    setPayloadDraft(seedPayload);
    setEnvelope(null);
    setDecryptResult(null);
    setActiveStage(1);

    // Stage 1: DLP
    const dlp = await evaluateEdgeDlp(seedPayload, freshTrace.correlation_id, freshTrace.traceparent);
    setDlpResult(dlp);
    appendAudit({
      stage: 1,
      event_type: 'DLP_TOKENIZED',
      severity: 'SUCCESS',
      title: `Walkthrough Step 1: Tokenized ${dlp.findings.length} Fields`,
      detail: 'Edge DLP tokenized NRIC, SSN, and PCI PAN before AI/storage.',
      correlation_id: freshTrace.correlation_id,
      traceparent: freshTrace.traceparent,
      metadata: { rules: dlp.findings.map((f) => f.rule_id) }
    });

    const t1 = window.setTimeout(async () => {
      setActiveStage(2);
      const env = await encryptEnvelopeWithWebCrypto(
        dlp.sanitized_payload,
        dlp.findings,
        freshKek,
        freshTrace.correlation_id,
        freshTrace.traceparent
      );
      setEnvelope(env);
      appendAudit({
        stage: 2,
        event_type: 'ENVELOPE_ENCRYPTED',
        severity: 'SUCCESS',
        title: `Walkthrough Step 2: Envelope Encrypted (${env.record_id})`,
        detail: 'Real WebCrypto AES-GCM DEK wrapped with non-extractable AES-KW KEK.',
        correlation_id: freshTrace.correlation_id,
        traceparent: freshTrace.traceparent,
        metadata: { record_id: env.record_id, aad: env.aad_text }
      });

      const t2 = window.setTimeout(async () => {
        setActiveStage(3);
        const revoked = revokeTenantKek(freshKek);
        setTenantKey(revoked);
        appendAudit({
          stage: 3,
          event_type: 'KEK_REVOKED',
          severity: 'WARN',
          title: `Walkthrough Step 3a: Tenant KEK Revoked (${revoked.key_id})`,
          detail: 'Tenant KEK destroyed from memory.',
          correlation_id: freshTrace.correlation_id,
          traceparent: freshTrace.traceparent,
          metadata: { key_id: revoked.key_id }
        });

        const shredCheck = await decryptEnvelopeWithWebCrypto(
          env,
          revoked,
          freshTrace.correlation_id,
          freshTrace.traceparent
        );
        setDecryptResult(shredCheck);
        appendAudit({
          stage: 3,
          event_type: 'CRYPTO_SHRED_VERIFIED',
          severity: 'CRITICAL',
          title: 'Walkthrough Step 3b: Crypto-Shredding Verified',
          detail: shredCheck.error_detail || 'CRYPTO_SHREDDED_KEY_REVOKED',
          correlation_id: freshTrace.correlation_id,
          traceparent: freshTrace.traceparent,
          metadata: { error_code: shredCheck.error_code }
        });
        setIsAutoPlaying(false);
      }, 950);
      timerRefs.current.push(t2);
    }, 950);
    timerRefs.current.push(t1);
  };

  const stage1Done = dlpResult?.status === 'PASS';
  const stage2Done = envelope !== null;
  const stage3Done = decryptResult?.status === 'CRYPTO_SHREDDED_KEY_REVOKED';

  const getStage1GateState = (gate: 1 | 2 | 3): GateVisualState => {
    if (animatingGate === gate) return 'running';
    if (animatingGate > gate) return 'passed';
    if (!dlpResult) return 'pending';
    if (dlpResult.status === 'BLOCK') {
      return gate === 1 ? 'blocked' : 'pending';
    }
    return 'passed';
  };

  const getStage2GateState = (gate: 1 | 2 | 3): GateVisualState => {
    if (animatingGate === gate) return 'running';
    if (animatingGate > gate) return 'passed';
    if (!envelope) return 'pending';
    return 'passed';
  };

  const getStage3GateState = (gate: 1 | 2 | 3): GateVisualState => {
    if (animatingGate === gate) return 'running';
    if (animatingGate > gate) return 'passed';
    if (!decryptResult) return 'pending';
    if (decryptResult.ok) return 'passed';
    if (decryptResult.status === 'CRYPTO_SHREDDED_KEY_REVOKED') {
      return gate === 1 ? 'blocked' : 'pending';
    }
    if (decryptResult.status === 'TENANT_KEY_MISMATCH') {
      if (gate === 1) return 'passed';
      if (gate === 2) return 'blocked';
      return 'pending';
    }
    // INTEGRITY_CHECK_FAILED
    if (gate < 3) return 'passed';
    return 'blocked';
  };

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
              Data Classification, Masking &amp; BYOK Crypto-Shredding
            </div>
            <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
              Interactive WebCrypto &amp; Edge DLP Simulator · $0.00 Browser Sandbox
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
            <span>{isAutoPlaying ? 'Running Walkthrough...' : 'Guided Walkthrough (3 Steps)'}</span>
          </button>

          <button type="button" className="btn btn-sm" onClick={handleReset}>
            <RotateCcw size={13} />
            <span>↺ Reset</span>
          </button>
        </div>
      </header>

      {/* Mission Storyboard Banner */}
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
            Mission Storyboard · Persona: Data Protection Officer (DPO)
          </div>
          <div style={{ fontSize: '13px', color: '#1e293b', lineHeight: 1.5 }}>
            Process a customer/payment payload safely for AI &amp; storage, encrypt it with a{' '}
            <strong>non-extractable WebCrypto Tenant KEK</strong>, and execute instant{' '}
            <strong>Right-to-Erasure via BYOK Crypto-Shredding</strong>.
          </div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '4px' }}>
          <span className={`badge ${tenantKey?.status === 'REVOKED' ? 'badge-crimson' : 'badge-emerald'}`}>
            {tenantKey?.status === 'REVOKED' ? 'KEK REVOKED (SHREDDED)' : `KEK ACTIVE · ${TENANT_ID}`}
          </span>
          <span className="mono" style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
            {traceCtx.correlation_id}
          </span>
        </div>
      </div>

      {/* 3-Step Visual Progress Stepper */}
      <div className="stepper-bar" role="tablist" aria-label="Data Classification &amp; BYOK Workflow Steps">
        <button
          type="button"
          role="tab"
          aria-selected={activeStage === 1}
          className={`stage-pill ${activeStage === 1 ? 'active' : stage1Done ? 'completed' : ''}`}
          onClick={() => {
            setShowTechProof(false);
            setActiveStage(1);
          }}
        >
          <span style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span className="stage-number">{stage1Done && activeStage !== 1 ? '✓' : '1'}</span>
            <span>Step 1: Edge DLP &amp; Tokenization</span>
          </span>
          {activeStage === 1 && <span style={{ fontSize: '11px' }}>ACTIVE</span>}
        </button>

        <span style={{ color: '#94a3b8' }} aria-hidden="true">
          →
        </span>

        <button
          type="button"
          role="tab"
          aria-selected={activeStage === 2}
          className={`stage-pill ${activeStage === 2 ? 'active' : stage2Done ? 'completed' : ''}`}
          onClick={() => {
            setShowTechProof(false);
            setActiveStage(2);
          }}
        >
          <span style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span className="stage-number">{stage2Done && activeStage !== 2 ? '✓' : '2'}</span>
            <span>Step 2: WebCrypto Envelope (DEK + KEK)</span>
          </span>
          {activeStage === 2 && <span style={{ fontSize: '11px' }}>ACTIVE</span>}
        </button>

        <span style={{ color: '#94a3b8' }} aria-hidden="true">
          →
        </span>

        <button
          type="button"
          role="tab"
          aria-selected={activeStage === 3}
          className={`stage-pill ${activeStage === 3 ? 'active' : stage3Done ? 'completed' : ''}`}
          onClick={() => {
            setShowTechProof(false);
            setActiveStage(3);
          }}
        >
          <span style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span className="stage-number">{stage3Done && activeStage !== 3 ? '✓' : '3'}</span>
            <span>Step 3: BYOK Revoke &amp; Crypto-Shred</span>
          </span>
          {activeStage === 3 && <span style={{ fontSize: '11px' }}>ACTIVE</span>}
        </button>
      </div>

      {/* Main 3-Pane Progressive-Disclosure Workbench */}
      <div className="workbench-grid">
        {/* LEFT PANE: Active Stage Controls */}
        <aside className="pane" aria-label="Step Controls">
          <div className="pane-header">
            <span>Step {activeStage} Controls</span>
          </div>
          <div className="pane-body">
            {activeStage === 1 && (
              <>
                <div>
                  <label
                    htmlFor="lab7-preset-select"
                    style={{
                      display: 'block',
                      fontSize: '12px',
                      fontWeight: 700,
                      color: 'var(--text-primary)',
                      marginBottom: '6px'
                    }}
                  >
                    1. Select Payload Preset
                  </label>
                  <select
                    id="lab7-preset-select"
                    className="select-control"
                    value={selectedPresetId}
                    onChange={(e) => handleSelectPreset(e.target.value)}
                  >
                    {LAB7_SAMPLE_PRESETS.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {Object.entries(payloadDraft).map(([field, val]) => (
                    <div key={field}>
                      <label
                        htmlFor={`field-${field}`}
                        className="mono"
                        style={{
                          display: 'block',
                          fontSize: '11px',
                          color: 'var(--text-secondary)',
                          marginBottom: '3px'
                        }}
                      >
                        {field}
                      </label>
                      <input
                        id={`field-${field}`}
                        type="text"
                        className="input-control mono"
                        value={val}
                        onChange={(e) =>
                          setPayloadDraft((prev) => ({ ...prev, [field]: e.target.value }))
                        }
                      />
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  className="btn btn-dark"
                  style={{ width: '100%' }}
                  disabled={animatingGate > 0}
                  onClick={() => runStage1Dlp()}
                >
                  <span>Run Edge DLP &amp; Tokenize</span>
                  <ArrowRight size={15} />
                </button>

                <hr style={{ border: 'none', borderTop: '1px solid var(--border-subtle)' }} />

                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)' }}>
                    Red-Team Negative Test
                  </div>
                  <button
                    type="button"
                    className="btn btn-danger-soft"
                    disabled={animatingGate > 0}
                    onClick={() => {
                      const attack = LAB7_SAMPLE_PRESETS.find((p) => p.attack_tag === '7A');
                      if (attack) {
                        setSelectedPresetId(attack.id);
                        setPayloadDraft({ ...attack.payload });
                        runStage1Dlp({ ...attack.payload });
                      }
                    }}
                  >
                    <div>
                      <div style={{ fontSize: '12.5px', fontWeight: 700 }}>
                        Scenario 7A: Unmasked Secret Leak
                      </div>
                      <div style={{ fontSize: '11.5px', fontWeight: 400 }}>
                        Injects raw api_key &amp; AKIA credential → BLOCK (DLP-003)
                      </div>
                    </div>
                  </button>
                </div>
              </>
            )}

            {activeStage === 2 && (
              <>
                <div
                  style={{
                    padding: '12px 14px',
                    borderRadius: 'var(--radius-sm)',
                    backgroundColor: 'var(--bg-canvas)',
                    border: '1px solid var(--border-subtle)'
                  }}
                >
                  <div style={{ fontSize: '12px', fontWeight: 700, marginBottom: '4px' }}>
                    Active Tenant KEK
                  </div>
                  <div className="mono" style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>
                    {tenantKey?.key_id ?? 'Provisioning...'} · AES-KW-256
                  </div>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>
                    extractable: false (non-exportable WebCrypto handle)
                  </div>
                </div>

                {!stage1Done && (
                  <div
                    style={{
                      padding: '10px 12px',
                      borderRadius: 'var(--radius-sm)',
                      backgroundColor: 'var(--accent-amber-dim)',
                      border: '1px solid var(--accent-amber-border)',
                      color: 'var(--accent-amber-ink)',
                      fontSize: '12px'
                    }}
                  >
                    Complete Step 1 (PASS) first so only tokenized data enters envelope encryption.
                  </div>
                )}

                <button
                  type="button"
                  className="btn btn-dark"
                  style={{ width: '100%' }}
                  disabled={!stage1Done || animatingGate > 0 || tenantKey?.status === 'REVOKED'}
                  onClick={() => runStage2Encrypt()}
                >
                  <Lock size={14} />
                  <span>Encrypt Envelope (WebCrypto)</span>
                </button>

                {envelope && (
                  <button
                    type="button"
                    className="btn btn-primary"
                    style={{ width: '100%' }}
                    onClick={() => {
                      setShowTechProof(false);
                      setActiveStage(3);
                    }}
                  >
                    <span>Proceed to Step 3: BYOK Revoke</span>
                    <ArrowRight size={14} />
                  </button>
                )}
              </>
            )}

            {activeStage === 3 && (
              <>
                <div
                  style={{
                    padding: '12px 14px',
                    borderRadius: 'var(--radius-sm)',
                    backgroundColor:
                      tenantKey?.status === 'REVOKED'
                        ? 'var(--accent-crimson-dim)'
                        : 'var(--accent-emerald-dim)',
                    border: `1px solid ${
                      tenantKey?.status === 'REVOKED'
                        ? 'var(--accent-crimson-border)'
                        : 'var(--accent-emerald-border)'
                    }`
                  }}
                >
                  <div style={{ fontSize: '12px', fontWeight: 700 }}>
                    Tenant KEK Status: {tenantKey?.status ?? 'UNKNOWN'}
                  </div>
                  <div className="mono" style={{ fontSize: '11px', marginTop: '2px' }}>
                    {tenantKey?.key_id}
                  </div>
                </div>

                <button
                  type="button"
                  className="btn btn-dark"
                  style={{ width: '100%' }}
                  disabled={!envelope || animatingGate > 0}
                  onClick={() => runStage3DecryptTest('NORMAL')}
                >
                  <KeyRound size={14} />
                  <span>Test Decryption (Active Key)</span>
                </button>

                <button
                  type="button"
                  className="btn btn-danger-soft"
                  style={{ width: '100%', justifyContent: 'center' }}
                  disabled={tenantKey?.status === 'REVOKED' || animatingGate > 0}
                  onClick={handleRevokeTenantKey}
                >
                  <Trash2 size={14} />
                  <span>Revoke Tenant Key (Crypto-Shred)</span>
                </button>

                <hr style={{ border: 'none', borderTop: '1px solid var(--border-subtle)' }} />

                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)' }}>
                    Red-Team &amp; Integrity Checks
                  </div>

                  <button
                    type="button"
                    className="btn btn-danger-soft"
                    disabled={!envelope || animatingGate > 0}
                    onClick={() => runStage3DecryptTest('NORMAL')}
                  >
                    <div>
                      <div style={{ fontSize: '12.5px', fontWeight: 700 }}>
                        Scenario 7B: Post-Revocation Read
                      </div>
                      <div style={{ fontSize: '11.5px', fontWeight: 400 }}>
                        Revoke key above, then verify CRYPTO_SHREDDED_KEY_REVOKED
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    className="btn btn-danger-soft"
                    disabled={!envelope || animatingGate > 0}
                    onClick={() => runStage3DecryptTest('CROSS_TENANT')}
                  >
                    <div>
                      <div style={{ fontSize: '12.5px', fontWeight: 700 }}>
                        Scenario 7C: Cross-Tenant Key Mismatch
                      </div>
                      <div style={{ fontSize: '11.5px', fontWeight: 400 }}>
                        Unwrap Tenant A DEK using Tenant B KEK → TENANT_KEY_MISMATCH
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    className="btn btn-danger-soft"
                    disabled={!envelope || animatingGate > 0 || tenantKey?.status === 'REVOKED'}
                    onClick={() => runStage3DecryptTest('TAMPER')}
                  >
                    <div>
                      <div style={{ fontSize: '12.5px', fontWeight: 700 }}>
                        Tamper Ciphertext / AAD Check
                      </div>
                      <div style={{ fontSize: '11.5px', fontWeight: 400 }}>
                        Flip ciphertext bit → AES-GCM INTEGRITY_CHECK_FAILED
                      </div>
                    </div>
                  </button>
                </div>
              </>
            )}
          </div>
        </aside>

        {/* CENTER PANE: Animated Security Gates + Executive Outcome + Proof Drawer */}
        <main className="pane" aria-label="Security Gate Verification">
          <div className="pane-header">
            <span>
              {activeStage === 1 && 'Stage 1 · Edge DLP Classification & Tokenization'}
              {activeStage === 2 && 'Stage 2 · WebCrypto Envelope Encryption (AES-KW + AES-GCM)'}
              {activeStage === 3 && 'Stage 3 · Tenant BYOK Revocation & Crypto-Shredding'}
            </span>
            <span className="badge badge-blue">Real WebCrypto</span>
          </div>

          <div className="pane-body">
            {/* STAGE 1 CENTER */}
            {activeStage === 1 && (
              <>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  <div className={`gate-card ${getStage1GateState(1)}`}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div style={{ fontWeight: 700, fontSize: '13px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                        {animatingGate === 1 ? <Loader2 size={15} className="spin" /> : <ShieldAlert size={15} />}
                        <span>Gate 1: Secret &amp; Credential Scanner (DLP-003)</span>
                      </div>
                      {getGateBadge(getStage1GateState(1))}
                    </div>
                    <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '4px' }}>
                      Fail-closed block on raw API keys, bearer tokens, or AWS AKIA credentials (HTTP 403).
                    </div>
                  </div>

                  <div className={`gate-card ${getStage1GateState(2)}`}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div style={{ fontWeight: 700, fontSize: '13px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                        {animatingGate === 2 ? <Loader2 size={15} className="spin" /> : <ShieldCheck size={15} />}
                        <span>Gate 2: PII &amp; PCI Classifier (DLP-001, DLP-002, DLP-004)</span>
                      </div>
                      {getGateBadge(getStage1GateState(2))}
                    </div>
                    <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '4px' }}>
                      Detects PCI PANs, US SSNs, and Singapore NRIC / Malaysia MyKad identifiers.
                    </div>
                  </div>

                  <div className={`gate-card ${getStage1GateState(3)}`}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div style={{ fontWeight: 700, fontSize: '13px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                        {animatingGate === 3 ? <Loader2 size={15} className="spin" /> : <FileLock2 size={15} />}
                        <span>Gate 3: Deterministic SHA-256 Edge Tokenizer</span>
                      </div>
                      {getGateBadge(getStage1GateState(3))}
                    </div>
                    <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '4px' }}>
                      Replaces sensitive fields with deterministic <code className="mono">tok_&lt;type&gt;_&lt;sha256_8&gt;</code> pseudonyms.
                    </div>
                  </div>
                </div>

                {dlpResult && (
                  <>
                    <div
                      className={`gate-card ${dlpResult.status === 'PASS' ? 'passed' : 'blocked'}`}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                        <strong style={{ fontSize: '13.5px' }}>
                          {dlpResult.status === 'PASS'
                            ? 'Edge DLP Passed — Raw PII/PCI Tokenized Before AI & Storage'
                            : 'Edge DLP Blocked — Secret Leak Prevented (HTTP 403)'}
                        </strong>
                        <span className={`badge ${dlpResult.status === 'PASS' ? 'badge-emerald' : 'badge-crimson'}`}>
                          HTTP {dlpResult.http_status}
                        </span>
                      </div>
                      <div style={{ fontSize: '12.5px', color: 'var(--text-secondary)' }}>
                        {dlpResult.status === 'PASS'
                          ? `${dlpResult.findings.length} sensitive fields tokenized. Raw values never leave the edge.`
                          : dlpResult.blocked_reason}
                      </div>
                      {dlpResult.status === 'PASS' && (
                        <div style={{ marginTop: '10px' }}>
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() => {
                              setShowTechProof(false);
                              setActiveStage(2);
                            }}
                          >
                            <span>Continue to Step 2: Envelope Encryption</span>
                            <ArrowRight size={13} />
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Raw vs Tokenized Diff Table */}
                    <div className="data-table-wrapper">
                      <table className="data-table">
                        <thead>
                          <tr>
                            <th>Field</th>
                            <th>Rule / Class</th>
                            <th>Raw Preview</th>
                            <th>Edge Output</th>
                          </tr>
                        </thead>
                        <tbody>
                          {dlpResult.findings.map((f, idx) => (
                            <tr key={`${f.rule_id}-${f.field_path}-${idx}`}>
                              <td className="mono">{f.field_path}</td>
                              <td>
                                <span className="badge badge-slate">{f.rule_id}</span>{' '}
                                <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                                  {f.classification}
                                </span>
                              </td>
                              <td className="mono" style={{ color: 'var(--accent-crimson-ink)' }}>
                                {f.original_preview}
                              </td>
                              <td className="mono" style={{ color: 'var(--accent-emerald-ink)' }}>
                                {f.replacement}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </>
                )}

                <div>
                  <button
                    type="button"
                    className="proof-drawer-toggle"
                    onClick={() => setShowTechProof((prev) => !prev)}
                  >
                    <span>Technical Proof Drawer · DLP Rules, Diff &amp; W3C Trace</span>
                    {showTechProof ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
                  </button>
                  {showTechProof && (
                    <pre className="code-block" style={{ marginTop: '8px' }}>
                      {JSON.stringify(
                        {
                          correlation_id: dlpResult?.correlation_id ?? traceCtx.correlation_id,
                          traceparent: dlpResult?.traceparent ?? traceCtx.traceparent,
                          rules_loaded: LAB7_DLP_RULES.map((r) => `${r.id}:${r.name}:${r.action}`),
                          sanitized_payload: dlpResult?.sanitized_payload ?? null
                        },
                        null,
                        2
                      )}
                    </pre>
                  )}
                </div>
              </>
            )}

            {/* STAGE 2 CENTER */}
            {activeStage === 2 && (
              <>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  <div className={`gate-card ${getStage2GateState(1)}`}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div style={{ fontWeight: 700, fontSize: '13px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                        {animatingGate === 1 ? <Loader2 size={15} className="spin" /> : <KeyRound size={15} />}
                        <span>Gate 1: Ephemeral AES-GCM-256 DEK + 96-bit CSPRNG IV</span>
                      </div>
                      {getGateBadge(getStage2GateState(1))}
                    </div>
                    <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '4px' }}>
                      Generates a fresh per-record Data Encryption Key and 12-byte random IV via <code className="mono">crypto.getRandomValues</code>.
                    </div>
                  </div>

                  <div className={`gate-card ${getStage2GateState(2)}`}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div style={{ fontWeight: 700, fontSize: '13px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                        {animatingGate === 2 ? <Loader2 size={15} className="spin" /> : <Lock size={15} />}
                        <span>Gate 2: AES-GCM Authenticated Encryption with Tenant AAD</span>
                      </div>
                      {getGateBadge(getStage2GateState(2))}
                    </div>
                    <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '4px' }}>
                      Binds ciphertext to <code className="mono">tenant_id|record_id|key_version</code> Additional Authenticated Data.
                    </div>
                  </div>

                  <div className={`gate-card ${getStage2GateState(3)}`}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div style={{ fontWeight: 700, fontSize: '13px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                        {animatingGate === 3 ? <Loader2 size={15} className="spin" /> : <ShieldCheck size={15} />}
                        <span>Gate 3: AES-KW Non-Extractable KEK Wrap &amp; Plaintext Discard</span>
                      </div>
                      {getGateBadge(getStage2GateState(3))}
                    </div>
                    <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '4px' }}>
                      Wraps DEK with <code className="mono">crypto.subtle.wrapKey</code>; only ciphertext + wrapped DEK are persisted.
                    </div>
                  </div>
                </div>

                {envelope && (
                  <div className="gate-card passed">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                      <strong style={{ fontSize: '13.5px' }}>
                        Envelope Stored — Plaintext Never Persisted
                      </strong>
                      <span className="badge badge-emerald">{envelope.record_id}</span>
                    </div>
                    <div className="mono" style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>
                      <div>AAD: {envelope.aad_text}</div>
                      <div>IV (96-bit): {truncateMiddle(envelope.iv_b64, 16, 8)}</div>
                      <div>Wrapped DEK: {truncateMiddle(envelope.wrapped_dek_b64, 20, 12)}</div>
                      <div>Ciphertext: {truncateMiddle(envelope.ciphertext_b64, 22, 12)}</div>
                    </div>
                  </div>
                )}

                <div>
                  <button
                    type="button"
                    className="proof-drawer-toggle"
                    onClick={() => setShowTechProof((prev) => !prev)}
                  >
                    <span>Technical Proof Drawer · WebCrypto Envelope Metadata</span>
                    {showTechProof ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
                  </button>
                  {showTechProof && (
                    <pre className="code-block" style={{ marginTop: '8px' }}>
                      {JSON.stringify(
                        {
                          tenant_kek: tenantKey,
                          envelope: envelope ?? 'Not encrypted yet'
                        },
                        null,
                        2
                      )}
                    </pre>
                  )}
                </div>
              </>
            )}

            {/* STAGE 3 CENTER */}
            {activeStage === 3 && (
              <>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  <div className={`gate-card ${getStage3GateState(1)}`}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div style={{ fontWeight: 700, fontSize: '13px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                        {animatingGate === 1 ? <Loader2 size={15} className="spin" /> : <KeyRound size={15} />}
                        <span>Gate 1: Tenant KEK Lookup &amp; Revocation Check</span>
                      </div>
                      {getGateBadge(getStage3GateState(1))}
                    </div>
                    <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '4px' }}>
                      Fails closed immediately with <code className="mono">CRYPTO_SHREDDED_KEY_REVOKED</code> if KEK is revoked.
                    </div>
                  </div>

                  <div className={`gate-card ${getStage3GateState(2)}`}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div style={{ fontWeight: 700, fontSize: '13px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                        {animatingGate === 2 ? <Loader2 size={15} className="spin" /> : <Lock size={15} />}
                        <span>Gate 2: AES-KW DEK Unwrap (Tenant Isolation)</span>
                      </div>
                      {getGateBadge(getStage3GateState(2))}
                    </div>
                    <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '4px' }}>
                      Foreign tenant KEKs fail <code className="mono">crypto.subtle.unwrapKey</code> with <code className="mono">TENANT_KEY_MISMATCH</code>.
                    </div>
                  </div>

                  <div className={`gate-card ${getStage3GateState(3)}`}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div style={{ fontWeight: 700, fontSize: '13px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                        {animatingGate === 3 ? <Loader2 size={15} className="spin" /> : <CheckCircle2 size={15} />}
                        <span>Gate 3: AES-GCM Authenticated Decryption &amp; AAD Check</span>
                      </div>
                      {getGateBadge(getStage3GateState(3))}
                    </div>
                    <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '4px' }}>
                      Verifies GCM authentication tag and AAD binding before returning tokenized record.
                    </div>
                  </div>
                </div>

                {decryptResult && (
                  <div className={`gate-card ${decryptResult.ok ? 'passed' : 'blocked'}`}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                      <strong style={{ fontSize: '13.5px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        {decryptResult.ok ? (
                          <>
                            <CheckCircle2 size={16} />
                            <span>Decryption Succeeded (Tokenized Payload Only)</span>
                          </>
                        ) : (
                          <>
                            <AlertTriangle size={16} />
                            <span>
                              {decryptResult.status === 'CRYPTO_SHREDDED_KEY_REVOKED'
                                ? 'CRYPTO-SHREDDED / UNREADABLE'
                                : decryptResult.status}
                            </span>
                          </>
                        )}
                      </strong>
                      <span className={`badge ${decryptResult.ok ? 'badge-emerald' : 'badge-crimson'}`}>
                        {decryptResult.error_code ?? 'OK'}
                      </span>
                    </div>
                    <div style={{ fontSize: '12.5px', color: 'var(--text-secondary)' }}>
                      {decryptResult.ok
                        ? 'Active Tenant KEK unwrapped the DEK. Note that PII/PCI fields remain tokenized.'
                        : decryptResult.error_detail}
                    </div>
                  </div>
                )}

                <div>
                  <button
                    type="button"
                    className="proof-drawer-toggle"
                    onClick={() => setShowTechProof((prev) => !prev)}
                  >
                    <span>Technical Proof Drawer · Revocation &amp; Unwrap Proof</span>
                    {showTechProof ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
                  </button>
                  {showTechProof && (
                    <pre className="code-block" style={{ marginTop: '8px' }}>
                      {JSON.stringify(
                        {
                          tenant_kek_state: tenantKey,
                          decrypt_verification: decryptResult ?? 'Run a decryption test to inspect proof'
                        },
                        null,
                        2
                      )}
                    </pre>
                  )}
                </div>
              </>
            )}
          </div>
        </main>

        {/* RIGHT PANE: Live Security Audit Log */}
        <aside className="pane" aria-label="Live Security Audit Log">
          <div className="pane-header">
            <span>Live Security Audit Log</span>
            <span className="badge badge-slate">{auditLog.length} events</span>
          </div>
          <div className="pane-body" style={{ maxHeight: '640px', overflowY: 'auto' }}>
            {auditLog.length === 0 ? (
              <div style={{ fontSize: '12.5px', color: 'var(--text-muted)' }}>
                Run Step 1 (Edge DLP) or Guided Walkthrough to stream real-time cryptographic and DLP audit events.
              </div>
            ) : (
              auditLog.map((evt) => {
                const isExpanded = Boolean(expandedLogIds[evt.id]);
                return (
                  <div
                    key={evt.id}
                    style={{
                      padding: '10px 12px',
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
                      {getAuditSeverityBadge(evt.severity)}
                      <span className="mono" style={{ fontSize: '10.5px', color: 'var(--text-muted)' }}>
                        {evt.timestamp.slice(11, 19)}Z
                      </span>
                    </div>
                    <div style={{ fontSize: '12.5px', fontWeight: 700, color: 'var(--text-primary)' }}>
                      {evt.title}
                    </div>
                    <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)', marginTop: '2px' }}>
                      {evt.detail}
                    </div>
                    <button
                      type="button"
                      className="nav-link"
                      style={{ padding: '3px 0', fontSize: '11px', marginTop: '4px' }}
                      onClick={() =>
                        setExpandedLogIds((prev) => ({ ...prev, [evt.id]: !prev[evt.id] }))
                      }
                    >
                      {isExpanded ? 'Hide Metadata' : 'Inspect Trace & Metadata'}
                    </button>
                    {isExpanded && (
                      <pre className="code-block" style={{ marginTop: '6px', fontSize: '10.5px' }}>
                        {JSON.stringify(
                          {
                            event_type: evt.event_type,
                            correlation_id: evt.correlation_id,
                            traceparent: evt.traceparent,
                            metadata: evt.metadata
                          },
                          null,
                          2
                        )}
                      </pre>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
