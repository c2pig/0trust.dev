import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Cloud,
  FastForward,
  KeyRound,
  Lock,
  LogOut,
  Mail,
  Play,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  Zap
} from 'lucide-react';
import {
  Lab1DecodedJwt,
  Lab1PersonaId,
  Lab1Role,
  Lab1ScimRecord,
  ObservabilitySpan
} from '../types';
import {
  callLab1Api,
  createVisitorSessionId,
  fetchLab1Config,
  Lab1Config,
  Lab1JitData,
  Lab1LogoutData,
  Lab1ProtectedData,
  Lab1ProvisionData
} from '../engine/lab1Client';
import { ObservabilityBar } from '../components/ObservabilityBar';

export interface WorkforceLabPageProps {
  onBackHome: () => void;
}

const PERSONAS: { id: Lab1PersonaId; name: string; email: string; department: string }[] = [
  {
    id: 'alex-chen',
    name: 'Alex Chen',
    email: 'alex.chen@acme-corp.io',
    department: 'Finance Operations'
  },
  {
    id: 'sarah-lin',
    name: 'Sarah Lin',
    email: 'sarah.lin@acme-corp.io',
    department: 'Payments Engineering'
  },
  {
    id: 'jordan-patel',
    name: 'Jordan Patel',
    email: 'jordan.patel@acme-corp.io',
    department: 'Security Audit'
  }
];

const ALL_ROLES: { role: Lab1Role; desc: string }[] = [
  { role: 'Viewer', desc: 'Read-only access to finance & audit dashboards' },
  { role: 'Payment Creator', desc: 'Create outbound wire & vendor payment batches' },
  { role: 'Audit Approver', desc: 'Approve & sign off high-value payment releases' }
];

const JUSTIFICATIONS = [
  'Emergency Q4 treasury wire audit (Ticket INC-4821)',
  'Investigate blocked vendor settlement batch',
  'SOC 2 quarterly privileged access verification'
];

function formatCountdown(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const WorkforceLabPage: React.FC<WorkforceLabPageProps> = ({ onBackHome }) => {
  const [sessionId, setSessionId] = useState<string>(() => createVisitorSessionId());
  const [activeStep, setActiveStep] = useState<1 | 2 | 3>(1);
  const [labMode, setLabMode] = useState<'sandbox' | 'entra-external-id'>('sandbox');
  const [labConfig, setLabConfig] = useState<Lab1Config | null>(null);
  const [entraTicket, setEntraTicket] = useState<string>('');
  const [entraIdentity, setEntraIdentity] = useState<{ oid: string; email: string } | null>(null);
  const [entraError, setEntraError] = useState<string | null>(null);

  // Step 1 state
  const [personaId, setPersonaId] = useState<Lab1PersonaId>('alex-chen');
  const [selectedRoles, setSelectedRoles] = useState<Lab1Role[]>(['Viewer', 'Payment Creator']);
  const [step1Loading, setStep1Loading] = useState(false);
  const [step1Error, setStep1Error] = useState<{ status: number; message: string; ruleId?: string } | null>(null);
  const [sessionJwt, setSessionJwt] = useState<string>('');
  const [sessionClaims, setSessionClaims] = useState<Lab1DecodedJwt | null>(null);

  // Step 2 state
  const [presentedSessionToken, setPresentedSessionToken] = useState<string>('');
  const [justification, setJustification] = useState<string>(JUSTIFICATIONS[0]);
  const [step2Loading, setStep2Loading] = useState(false);
  const [step2Error, setStep2Error] = useState<{ status: number; message: string } | null>(null);
  const [jitJwt, setJitJwt] = useState<string>('');
  const [jitClaims, setJitClaims] = useState<Lab1DecodedJwt | null>(null);
  const [jitRemainingSec, setJitRemainingSec] = useState<number>(0);
  const [isFastForwarded, setIsFastForwarded] = useState<boolean>(false);

  // Step 3 state
  const [presentedJitToken, setPresentedJitToken] = useState<string>('');
  const [step3Loading, setStep3Loading] = useState(false);
  const [protectedResult, setProtectedResult] = useState<{
    status: number;
    data: Lab1ProtectedData;
    label: string;
  } | null>(null);
  const [logoutResult, setLogoutResult] = useState<Lab1LogoutData | null>(null);

  // Glass-Box State & Shared Observability
  const [scimRecord, setScimRecord] = useState<Lab1ScimRecord | null>(null);
  const [idpMode, setIdpMode] = useState<string>('edge-webcrypto');
  const [spans, setSpans] = useState<ObservabilitySpan[]>([]);

  const hasSodConflict =
    selectedRoles.includes('Payment Creator') && selectedRoles.includes('Audit Approver');

  useEffect(() => {
    fetchLab1Config().then(setLabConfig);

    // Parse OIDC callback query params from hash (#/workforce-journey?entra_ticket=...)
    const hashQuery = window.location.hash.includes('?')
      ? window.location.hash.split('?')[1]
      : window.location.search.replace(/^\?/, '');
    if (hashQuery) {
      const params = new URLSearchParams(hashQuery);
      const ticket = params.get('entra_ticket');
      const oid = params.get('oid');
      const email = params.get('email');
      const err = params.get('entra_error');
      if (ticket && oid && email) {
        setLabMode('entra-external-id');
        setIdpMode('entra-external-id');
        setEntraTicket(ticket);
        setEntraIdentity({ oid, email });
        setEntraError(null);
      } else if (err) {
        setLabMode('entra-external-id');
        setEntraError(err);
      }
    }
  }, []);

  // Live 15:00 countdown timer
  useEffect(() => {
    if (jitRemainingSec <= 0 || isFastForwarded) return;
    const timer = window.setInterval(() => {
      setJitRemainingSec((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [jitRemainingSec, isFastForwarded]);

  const recordSpan = (span: ObservabilitySpan) => {
    setSpans((prev) => [span, ...prev].slice(0, 30));
  };

  const handleResetLab = (nextMode?: 'sandbox' | 'entra-external-id') => {
    const targetMode = nextMode || labMode;
    setSessionId(createVisitorSessionId());
    setActiveStep(1);
    setPersonaId('alex-chen');
    setSelectedRoles(['Viewer', 'Payment Creator']);
    setStep1Error(null);
    setSessionJwt('');
    setSessionClaims(null);
    setPresentedSessionToken('');
    setStep2Error(null);
    setJitJwt('');
    setJitClaims(null);
    setJitRemainingSec(0);
    setIsFastForwarded(false);
    setPresentedJitToken('');
    setProtectedResult(null);
    setLogoutResult(null);
    setScimRecord(null);
    setSpans([]);
    setIdpMode(targetMode === 'entra-external-id' ? 'entra-external-id' : 'edge-webcrypto');
  };

  const handleSwitchMode = (nextMode: 'sandbox' | 'entra-external-id') => {
    setLabMode(nextMode);
    setEntraError(null);
    handleResetLab(nextMode);
  };

  const toggleRole = (role: Lab1Role) => {
    setStep1Error(null);
    setSelectedRoles((prev) =>
      prev.includes(role) ? prev.filter((r) => r !== role) : [...prev, role]
    );
  };

  const handleProvision = async (overrideRoles?: Lab1Role[]) => {
    const rolesToSend = overrideRoles || selectedRoles;
    if (overrideRoles) {
      setSelectedRoles(overrideRoles);
    }
    setStep1Loading(true);
    setStep1Error(null);

    const res = await callLab1Api<Lab1ProvisionData>('/api/lab1/login-provision', {
      sessionId,
      body: {
        personaId,
        roles: rolesToSend,
        mode: labMode,
        entra_ticket: entraTicket || undefined
      }
    });
    recordSpan(res.span);
    setStep1Loading(false);

    if (!res.ok || !res.data.session_jwt) {
      setStep1Error({
        status: res.status,
        message: res.data.message || 'Provisioning failed.',
        ruleId: res.data.rule_id
      });
      return;
    }

    setSessionJwt(res.data.session_jwt);
    setSessionClaims(res.data.decoded_claims || null);
    if (res.data.scim_record) setScimRecord(res.data.scim_record);
    if (res.data.idp_mode) setIdpMode(res.data.idp_mode);
    // Pre-stage handoff
    setPresentedSessionToken(res.data.session_jwt);
  };

  const handleHandoffToStep2 = () => {
    setPresentedSessionToken(sessionJwt);
    setStep2Error(null);
    setActiveStep(2);
  };

  const handleRequestJit = async () => {
    setStep2Loading(true);
    setStep2Error(null);
    setIsFastForwarded(false);

    const res = await callLab1Api<Lab1JitData>('/api/lab1/request-jit', {
      sessionId,
      bearerToken: presentedSessionToken,
      body: { justification, ttl_seconds: 900, mode: labMode }
    });
    recordSpan(res.span);
    setStep2Loading(false);

    if (!res.ok || !res.data.jit_jwt) {
      setStep2Error({
        status: res.status,
        message: res.data.message || 'JIT elevation request rejected.'
      });
      return;
    }

    setJitJwt(res.data.jit_jwt);
    setJitClaims(res.data.decoded_claims || null);
    setJitRemainingSec(res.data.expires_in || 900);
    if (res.data.scim_record) setScimRecord(res.data.scim_record);
    setPresentedJitToken(res.data.jit_jwt);
  };

  const handleFastForward = () => {
    setIsFastForwarded(true);
    setJitRemainingSec(0);
  };

  const handleHandoffToStep3 = () => {
    setPresentedJitToken(jitJwt);
    setProtectedResult(null);
    setActiveStep(3);
  };

  const handleProtectedCall = async (label: string) => {
    setStep3Loading(true);
    const res = await callLab1Api<Lab1ProtectedData>('/api/lab1/protected-call', {
      sessionId,
      bearerToken: presentedJitToken,
      body: {
        action: 'APPROVE_TREASURY_LEDGER_READ',
        simulate_expired: isFastForwarded
      }
    });
    recordSpan(res.span);
    setStep3Loading(false);
    setProtectedResult({
      status: res.status,
      data: res.data,
      label
    });
  };

  const handleUniversalLogout = async () => {
    setStep3Loading(true);
    const res = await callLab1Api<Lab1LogoutData>('/api/lab1/logout', {
      sessionId,
      bearerToken: presentedJitToken || sessionJwt,
      body: {
        session_jwt: sessionJwt,
        jit_jwt: presentedJitToken || jitJwt,
        mode: labMode,
        reason: 'Operator triggered Universal Logout (OpenID CAEP)'
      }
    });
    recordSpan(res.span);
    setStep3Loading(false);
    setLogoutResult(res.data);
    if (res.data.scim_record) setScimRecord(res.data.scim_record);
  };

  const activeDecodedClaims =
    activeStep === 1
      ? sessionClaims
      : activeStep === 2
        ? jitClaims || sessionClaims
        : jitClaims || sessionClaims;

  return (
    <div style={{ minHeight: '100vh', backgroundColor: 'var(--bg-canvas)', paddingBottom: '96px' }}>
      {/* Focused Lab Header */}
      <header
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 40,
          backgroundColor: 'rgba(255,255,255,0.95)',
          backdropFilter: 'blur(10px)',
          borderBottom: '1px solid var(--border-subtle)',
          padding: '12px 28px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
          flexWrap: 'wrap'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <button type="button" className="btn" onClick={onBackHome}>
            <ArrowLeft size={15} />
            <span>Back to Portfolio</span>
          </button>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span className="badge badge-emerald">LAB 1 · LIVE EDGE</span>
              <h1 style={{ fontSize: '16px', fontWeight: 700, color: 'var(--text-primary)' }}>
                Workforce Identity Lifecycle (Joiner/SoD → 15m JIT → Universal Logout)
              </h1>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <div
            role="group"
            aria-label="Execution Mode"
            style={{
              display: 'inline-flex',
              padding: '3px',
              borderRadius: '8px',
              backgroundColor: '#f1f5f9',
              border: '1px solid var(--border-subtle)'
            }}
          >
            <button
              type="button"
              onClick={() => handleSwitchMode('sandbox')}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                padding: '5px 10px',
                borderRadius: '6px',
                border: 'none',
                fontSize: '12px',
                fontWeight: 600,
                cursor: 'pointer',
                backgroundColor: labMode === 'sandbox' ? '#ffffff' : 'transparent',
                color: labMode === 'sandbox' ? 'var(--text-primary)' : 'var(--text-muted)',
                boxShadow: labMode === 'sandbox' ? 'var(--shadow-sm)' : 'none',
                fontFamily: 'inherit'
              }}
            >
              <Zap size={13} color="#059669" />
              <span>Edge Sandbox</span>
            </button>
            <button
              type="button"
              onClick={() => handleSwitchMode('entra-external-id')}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                padding: '5px 10px',
                borderRadius: '6px',
                border: 'none',
                fontSize: '12px',
                fontWeight: 600,
                cursor: 'pointer',
                backgroundColor: labMode === 'entra-external-id' ? '#ffffff' : 'transparent',
                color: labMode === 'entra-external-id' ? '#1d4ed8' : 'var(--text-muted)',
                boxShadow: labMode === 'entra-external-id' ? 'var(--shadow-sm)' : 'none',
                fontFamily: 'inherit'
              }}
            >
              <Cloud size={13} color="#2563eb" />
              <span>Live Entra External ID</span>
            </button>
          </div>
          <span
            style={{
              fontSize: '11.5px',
              fontFamily: 'var(--font-mono)',
              backgroundColor: '#f1f5f9',
              border: '1px solid var(--border-subtle)',
              padding: '4px 10px',
              borderRadius: '6px',
              color: 'var(--text-secondary)'
            }}
          >
            {entraIdentity ? `oid: ${entraIdentity.oid.slice(0, 12)}…` : `session: ${sessionId}`}
          </span>
          <span
            style={{
              fontSize: '11.5px',
              fontWeight: 600,
              backgroundColor: labMode === 'entra-external-id' ? '#eff6ff' : '#ecfdf5',
              border:
                labMode === 'entra-external-id' ? '1px solid #bfdbfe' : '1px solid #a7f3d0',
              padding: '4px 10px',
              borderRadius: '6px',
              color: labMode === 'entra-external-id' ? '#1e40af' : '#065f46'
            }}
          >
            IdpAdapter: {idpMode}
          </span>
          <button type="button" className="btn" onClick={() => handleResetLab()}>
            <RotateCcw size={14} />
            <span>Reset Lab</span>
          </button>
        </div>
      </header>

      <main style={{ maxWidth: '1320px', margin: '0 auto', padding: '24px 28px' }}>
        {/* 3-Step Glass-Box Horizontal Stepper */}
        <section
          aria-label="Lab 1 Workflow Steps"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
            gap: '14px',
            marginBottom: '24px'
          }}
        >
          {[
            {
              step: 1 as const,
              title: 'Step 1: Select Account & Roles',
              sub: 'SCIM 2.0 + SoD Matrix → Session Token',
              done: Boolean(sessionJwt)
            },
            {
              step: 2 as const,
              title: 'Step 2: Request 15m JIT Token',
              sub: 'Present Session JWT → 15:00 JIT Token',
              done: Boolean(jitJwt)
            },
            {
              step: 3 as const,
              title: 'Step 3: API Call & Universal Logout',
              sub: 'HTTP 200 → CAEP Revoke → Replay 401',
              done: Boolean(logoutResult && protectedResult?.status === 401)
            }
          ].map((item) => {
            const isActive = activeStep === item.step;
            return (
              <button
                key={item.step}
                type="button"
                onClick={() => setActiveStep(item.step)}
                style={{
                  textAlign: 'left',
                  padding: '14px 16px',
                  borderRadius: '10px',
                  backgroundColor: isActive ? '#ffffff' : '#f8fafc',
                  border: isActive
                    ? '2px solid var(--accent-primary)'
                    : item.done
                      ? '1.5px solid var(--accent-emerald)'
                      : '1px solid var(--border-subtle)',
                  boxShadow: isActive ? 'var(--shadow-md)' : 'none',
                  cursor: 'pointer',
                  fontFamily: 'inherit'
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginBottom: '4px'
                  }}
                >
                  <span
                    className={`badge ${item.done ? 'badge-emerald' : isActive ? 'badge-blue' : ''}`}
                  >
                    STEP {item.step}
                  </span>
                  {item.done && <CheckCircle2 size={16} color="#059669" />}
                </div>
                <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-primary)' }}>
                  {item.title}
                </div>
                <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>
                  {item.sub}
                </div>
              </button>
            );
          })}
        </section>

        {/* Main 2-Column Glass-Box Layout */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(0, 1.35fr) minmax(340px, 1fr)',
            gap: '20px',
            alignItems: 'start'
          }}
        >
          {/* LEFT: Active Step Interactive Card */}
          <section
            style={{
              backgroundColor: '#ffffff',
              border: '1px solid var(--border-subtle)',
              borderRadius: '12px',
              padding: '24px',
              boxShadow: 'var(--shadow-sm)'
            }}
          >
            {/* STEP 1 */}
            {activeStep === 1 && (
              <div>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginBottom: '14px',
                    flexWrap: 'wrap',
                    gap: '8px'
                  }}
                >
                  <div>
                    <h2 style={{ fontSize: '18px', fontWeight: 700, color: 'var(--text-primary)' }}>
                      Step 1: Joiner Provisioning, SoD Check &amp; Session Token
                    </h2>
                    <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                      Pick a demo persona and assign roles. Selecting conflicting finance roles
                      triggers <code>SOD-FIN-001</code> (HTTP 403).
                    </p>
                  </div>
                  <code
                    style={{
                      fontSize: '11.5px',
                      backgroundColor: '#eff6ff',
                      color: '#1e40af',
                      padding: '4px 9px',
                      borderRadius: '5px',
                      border: '1px solid #bfdbfe'
                    }}
                  >
                    POST /api/lab1/login-provision
                  </code>
                </div>

                {/* 1. Identity Source: Sandbox Persona OR Entra External ID Email OTP */}
                {labMode === 'entra-external-id' ? (
                  <div
                    style={{
                      marginBottom: '18px',
                      padding: '14px',
                      borderRadius: '10px',
                      border: '1px solid #bfdbfe',
                      backgroundColor: '#eff6ff'
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        marginBottom: '8px',
                        flexWrap: 'wrap',
                        gap: '6px'
                      }}
                    >
                      <span style={{ fontSize: '12.5px', fontWeight: 700, color: '#1e40af' }}>
                        1. Entra External ID — Passwordless Email OTP
                      </span>
                      <span className="badge badge-blue">OIDC PKCE · Unique oid</span>
                    </div>

                    {entraError && (
                      <div
                        style={{
                          marginBottom: '10px',
                          padding: '8px 10px',
                          borderRadius: '6px',
                          backgroundColor: '#fef2f2',
                          border: '1px solid #fecaca',
                          color: '#991b1b',
                          fontSize: '12px'
                        }}
                      >
                        Entra OIDC Notice: <code>{entraError}</code>
                      </div>
                    )}

                    {entraIdentity ? (
                      <div
                        style={{
                          padding: '10px 12px',
                          borderRadius: '8px',
                          backgroundColor: '#ecfdf5',
                          border: '1px solid #a7f3d0',
                          color: '#065f46',
                          fontSize: '12.5px'
                        }}
                      >
                        <strong>✓ Verified via Entra External ID:</strong>{' '}
                        <code>{entraIdentity.email}</code> · unique <code>oid</code>:{' '}
                        <code>{entraIdentity.oid}</code>
                      </div>
                    ) : labConfig?.entra_external_id_configured ? (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                        <a href="/api/lab1/entra/login" className="btn btn-dark">
                          <Mail size={14} />
                          <span>Sign in with Email OTP (Microsoft Entra) →</span>
                        </a>
                        <span style={{ fontSize: '12px', color: '#475569' }}>
                          Uses your own email for a 6-digit Microsoft OTP (zero collisions).
                        </span>
                      </div>
                    ) : (
                      <div style={{ fontSize: '12px', color: '#1e3a8a', lineHeight: 1.55 }}>
                        <strong>Live Entra External ID Not Configured Yet:</strong> Set{' '}
                        <code>ENTRA_EXT_TENANT_ID</code>, <code>ENTRA_EXT_CLIENT_ID</code>,{' '}
                        <code>ENTRA_EXT_CLIENT_SECRET</code>, and <code>PRIVILEGED_GROUP_ID</code>{' '}
                        (plus optional <code>PAM_API_URL</code>) in Cloudflare Pages secrets to
                        enable live Email OTP sign-in. Switch to <strong>Edge Sandbox</strong>{' '}
                        anytime for instant <code>$0/mo</code> testing.
                      </div>
                    )}
                  </div>
                ) : (
                  <div style={{ marginBottom: '18px' }}>
                    <label
                      style={{
                        display: 'block',
                        fontSize: '12px',
                        fontWeight: 700,
                        color: 'var(--text-secondary)',
                        marginBottom: '8px'
                      }}
                    >
                      1. Select Demo Persona
                    </label>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
                      {PERSONAS.map((p) => {
                        const active = personaId === p.id;
                        return (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => setPersonaId(p.id)}
                            style={{
                              textAlign: 'left',
                              padding: '10px 12px',
                              borderRadius: '8px',
                              border: active
                                ? '1.5px solid var(--accent-primary)'
                                : '1px solid var(--border-subtle)',
                              backgroundColor: active ? '#eff6ff' : '#f8fafc',
                              cursor: 'pointer',
                              fontFamily: 'inherit'
                            }}
                          >
                            <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)' }}>
                              {p.name}
                            </div>
                            <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                              {p.department}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Role Checkboxes */}
                <div style={{ marginBottom: '18px' }}>
                  <label
                    style={{
                      display: 'block',
                      fontSize: '12px',
                      fontWeight: 700,
                      color: 'var(--text-secondary)',
                      marginBottom: '8px'
                    }}
                  >
                    2. Assign Directory Roles (Separation of Duties Matrix)
                  </label>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {ALL_ROLES.map((item) => {
                      const checked = selectedRoles.includes(item.role);
                      return (
                        <label
                          key={item.role}
                          style={{
                            display: 'flex',
                            alignItems: 'flex-start',
                            gap: '10px',
                            padding: '10px 12px',
                            borderRadius: '8px',
                            border: checked
                              ? '1px solid var(--accent-primary-border)'
                              : '1px solid var(--border-subtle)',
                            backgroundColor: checked ? '#f8fafc' : '#ffffff',
                            cursor: 'pointer'
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleRole(item.role)}
                            style={{ marginTop: '3px' }}
                          />
                          <div>
                            <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>
                              {item.role}
                            </div>
                            <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                              {item.desc}
                            </div>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                </div>

                {/* SoD Warning */}
                {hasSodConflict && (
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px',
                      backgroundColor: '#fef2f2',
                      border: '1px solid #fecaca',
                      borderRadius: '8px',
                      padding: '10px 12px',
                      marginBottom: '16px',
                      color: '#991b1b',
                      fontSize: '12.5px'
                    }}
                  >
                    <ShieldAlert size={18} />
                    <span>
                      <strong>SoD Conflict Detected:</strong> Combining <em>Payment Creator</em> +{' '}
                      <em>Audit Approver</em> violates <code>SOD-FIN-001</code>. Submitting will
                      return HTTP 403.
                    </span>
                  </div>
                )}

                {/* Action Buttons */}
                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '16px' }}>
                  <button
                    type="button"
                    className="btn btn-emerald"
                    disabled={step1Loading}
                    onClick={() => handleProvision()}
                  >
                    <UserCheck size={15} />
                    <span>
                      {step1Loading ? 'Provisioning…' : 'Provision & Mint Session Token'}
                    </span>
                  </button>

                  <button
                    type="button"
                    className="btn"
                    disabled={step1Loading}
                    onClick={() => handleProvision(['Payment Creator', 'Audit Approver'])}
                    style={{ borderColor: '#fecaca', color: '#991b1b', backgroundColor: '#fef2f2' }}
                  >
                    <AlertTriangle size={14} />
                    <span>Test SoD Conflict (HTTP 403)</span>
                  </button>
                </div>

                {/* Step 1 Error */}
                {step1Error && (
                  <div
                    style={{
                      backgroundColor: '#fef2f2',
                      border: '1px solid #fecaca',
                      borderRadius: '8px',
                      padding: '12px',
                      marginBottom: '14px',
                      color: '#991b1b',
                      fontSize: '13px'
                    }}
                  >
                    <strong>HTTP {step1Error.status} Rejected</strong>{' '}
                    {step1Error.ruleId && <code>({step1Error.ruleId})</code>}:{' '}
                    {step1Error.message}
                  </div>
                )}

                {/* Minted Session Token + Handoff */}
                {sessionJwt && (
                  <div
                    style={{
                      backgroundColor: '#ecfdf5',
                      border: '1px solid #a7f3d0',
                      borderRadius: '10px',
                      padding: '14px'
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        marginBottom: '8px'
                      }}
                    >
                      <span style={{ fontSize: '13px', fontWeight: 700, color: '#065f46' }}>
                        ✓ SCIM 2.0 User Provisioned &amp; Signed Session Token Minted
                      </span>
                      <span className="badge badge-emerald">HTTP 200</span>
                    </div>
                    <pre
                      style={{
                        backgroundColor: '#0f172a',
                        color: '#6ee7b7',
                        padding: '10px',
                        borderRadius: '6px',
                        fontSize: '11px',
                        overflowX: 'auto',
                        whiteSpace: 'pre-wrap',
                        wordBreak: 'break-all',
                        marginBottom: '12px'
                      }}
                    >
                      {sessionJwt}
                    </pre>
                    <button type="button" className="btn btn-dark" onClick={handleHandoffToStep2}>
                      <span>Hand Off Session Token to Step 2</span>
                      <ArrowRight size={15} />
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* STEP 2 */}
            {activeStep === 2 && (
              <div>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginBottom: '14px',
                    flexWrap: 'wrap',
                    gap: '8px'
                  }}
                >
                  <div>
                    <h2 style={{ fontSize: '18px', fontWeight: 700, color: 'var(--text-primary)' }}>
                      Step 2: Request 15-Minute JIT Elevation Token
                    </h2>
                    <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                      Present your Step 1 Session Token to mint a short-lived{' '}
                      <code>scope: admin:temp</code> token (<code>exp: +900s</code>).
                    </p>
                  </div>
                  <code
                    style={{
                      fontSize: '11.5px',
                      backgroundColor: '#eff6ff',
                      color: '#1e40af',
                      padding: '4px 9px',
                      borderRadius: '5px',
                      border: '1px solid #bfdbfe'
                    }}
                  >
                    POST /api/lab1/request-jit
                  </code>
                </div>

                {/* Presented Session Token */}
                <div style={{ marginBottom: '14px' }}>
                  <label
                    style={{
                      display: 'block',
                      fontSize: '12px',
                      fontWeight: 700,
                      color: 'var(--text-secondary)',
                      marginBottom: '6px'
                    }}
                  >
                    Authorization: Bearer &lt;session_jwt&gt; (Editable for Tamper Testing)
                  </label>
                  <textarea
                    rows={3}
                    value={presentedSessionToken}
                    onChange={(e) => setPresentedSessionToken(e.target.value)}
                    placeholder="Complete Step 1 first or paste a signed Session JWT..."
                    style={{
                      width: '100%',
                      fontFamily: 'var(--font-mono)',
                      fontSize: '11.5px',
                      padding: '10px',
                      borderRadius: '8px',
                      border: '1px solid var(--border-strong)',
                      backgroundColor: '#f8fafc',
                      color: 'var(--text-primary)'
                    }}
                  />
                </div>

                {/* Justification */}
                <div style={{ marginBottom: '16px' }}>
                  <label
                    style={{
                      display: 'block',
                      fontSize: '12px',
                      fontWeight: 700,
                      color: 'var(--text-secondary)',
                      marginBottom: '6px'
                    }}
                  >
                    PAM Elevation Justification
                  </label>
                  <select
                    value={justification}
                    onChange={(e) => setJustification(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '9px 12px',
                      borderRadius: '8px',
                      border: '1px solid var(--border-strong)',
                      backgroundColor: '#ffffff',
                      fontSize: '13px'
                    }}
                  >
                    {JUSTIFICATIONS.map((j) => (
                      <option key={j} value={j}>
                        {j}
                      </option>
                    ))}
                  </select>
                </div>

                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '16px' }}>
                  <button
                    type="button"
                    className="btn btn-emerald"
                    disabled={step2Loading}
                    onClick={handleRequestJit}
                  >
                    <KeyRound size={15} />
                    <span>{step2Loading ? 'Minting JIT…' : 'Request 15m JIT Token'}</span>
                  </button>
                </div>

                {step2Error && (
                  <div
                    style={{
                      backgroundColor: '#fef2f2',
                      border: '1px solid #fecaca',
                      borderRadius: '8px',
                      padding: '12px',
                      marginBottom: '14px',
                      color: '#991b1b',
                      fontSize: '13px'
                    }}
                  >
                    <strong>HTTP {step2Error.status} Rejected:</strong> {step2Error.message}
                  </div>
                )}

                {jitJwt && (
                  <div
                    style={{
                      backgroundColor: '#eff6ff',
                      border: '1px solid #bfdbfe',
                      borderRadius: '10px',
                      padding: '14px'
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        marginBottom: '10px',
                        flexWrap: 'wrap',
                        gap: '8px'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <Clock size={16} color="#1d4ed8" />
                        <span style={{ fontSize: '13px', fontWeight: 700, color: '#1e40af' }}>
                          JIT Window:{' '}
                          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '15px' }}>
                            {formatCountdown(jitRemainingSec)}
                          </span>
                          {isFastForwarded && ' (EXPIRED VIA FAST-FORWARD)'}
                        </span>
                      </div>

                      <button
                        type="button"
                        className="btn"
                        onClick={handleFastForward}
                        style={{
                          fontSize: '12px',
                          padding: '5px 10px',
                          backgroundColor: '#fef3c7',
                          borderColor: '#fde68a',
                          color: '#92400e'
                        }}
                      >
                        <FastForward size={13} />
                        <span>Fast-Forward 15:00</span>
                      </button>
                    </div>

                    <pre
                      style={{
                        backgroundColor: '#0f172a',
                        color: '#93c5fd',
                        padding: '10px',
                        borderRadius: '6px',
                        fontSize: '11px',
                        overflowX: 'auto',
                        whiteSpace: 'pre-wrap',
                        wordBreak: 'break-all',
                        marginBottom: '12px'
                      }}
                    >
                      {jitJwt}
                    </pre>

                    <button type="button" className="btn btn-dark" onClick={handleHandoffToStep3}>
                      <span>Hand Off JIT Token to Step 3</span>
                      <ArrowRight size={15} />
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* STEP 3 */}
            {activeStep === 3 && (
              <div>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginBottom: '14px',
                    flexWrap: 'wrap',
                    gap: '8px'
                  }}
                >
                  <div>
                    <h2 style={{ fontSize: '18px', fontWeight: 700, color: 'var(--text-primary)' }}>
                      Step 3: Protected API Call &amp; Universal Logout (CAEP)
                    </h2>
                    <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                      Verify the JIT token succeeds (HTTP 200), trigger Universal Logout, then
                      replay the exact same token to prove instant revocation (HTTP 401).
                    </p>
                  </div>
                  <code
                    style={{
                      fontSize: '11.5px',
                      backgroundColor: '#eff6ff',
                      color: '#1e40af',
                      padding: '4px 9px',
                      borderRadius: '5px',
                      border: '1px solid #bfdbfe'
                    }}
                  >
                    /api/lab1/protected-call &amp; /logout
                  </code>
                </div>

                {/* Presented JIT Token */}
                <div style={{ marginBottom: '16px' }}>
                  <label
                    style={{
                      display: 'block',
                      fontSize: '12px',
                      fontWeight: 700,
                      color: 'var(--text-secondary)',
                      marginBottom: '6px'
                    }}
                  >
                    Authorization: Bearer &lt;jit_jwt&gt;
                  </label>
                  <textarea
                    rows={3}
                    value={presentedJitToken}
                    onChange={(e) => setPresentedJitToken(e.target.value)}
                    placeholder="Complete Step 2 to receive a 15m JIT Token..."
                    style={{
                      width: '100%',
                      fontFamily: 'var(--font-mono)',
                      fontSize: '11.5px',
                      padding: '10px',
                      borderRadius: '8px',
                      border: '1px solid var(--border-strong)',
                      backgroundColor: '#f8fafc',
                      color: 'var(--text-primary)'
                    }}
                  />
                </div>

                {/* 3 Sequential Proof Actions */}
                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '16px' }}>
                  <button
                    type="button"
                    className="btn btn-emerald"
                    disabled={step3Loading}
                    onClick={() => handleProtectedCall('Initial Protected API Call')}
                  >
                    <Play size={14} />
                    <span>1. Call Protected API</span>
                  </button>

                  <button
                    type="button"
                    className="btn"
                    disabled={step3Loading}
                    onClick={handleUniversalLogout}
                    style={{
                      backgroundColor: '#fef2f2',
                      borderColor: '#fecaca',
                      color: '#991b1b'
                    }}
                  >
                    <LogOut size={14} />
                    <span>2. Trigger Universal Logout (CAEP)</span>
                  </button>

                  <button
                    type="button"
                    className="btn btn-dark"
                    disabled={step3Loading}
                    onClick={() => handleProtectedCall('Replay Same Token After Logout')}
                  >
                    <RefreshCw size={14} />
                    <span>3. Replay Same Token (Proof)</span>
                  </button>
                </div>

                {/* Protected Call Result */}
                {protectedResult && (
                  <div
                    style={{
                      backgroundColor: protectedResult.status === 200 ? '#ecfdf5' : '#fef2f2',
                      border:
                        protectedResult.status === 200
                          ? '1px solid #a7f3d0'
                          : '1px solid #fecaca',
                      borderRadius: '10px',
                      padding: '14px',
                      marginBottom: '14px'
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        marginBottom: '8px'
                      }}
                    >
                      <span
                        style={{
                          fontSize: '13px',
                          fontWeight: 700,
                          color: protectedResult.status === 200 ? '#065f46' : '#991b1b'
                        }}
                      >
                        {protectedResult.label}
                      </span>
                      <span
                        className={`badge ${protectedResult.status === 200 ? 'badge-emerald' : 'badge-crimson'}`}
                      >
                        HTTP {protectedResult.status}
                      </span>
                    </div>
                    <pre
                      style={{
                        backgroundColor: '#0f172a',
                        color: '#e2e8f0',
                        padding: '10px',
                        borderRadius: '6px',
                        fontSize: '11.5px',
                        overflowX: 'auto',
                        margin: 0
                      }}
                    >
                      {JSON.stringify(protectedResult.data, null, 2)}
                    </pre>
                  </div>
                )}

                {/* CAEP Universal Logout Result */}
                {logoutResult && (
                  <div
                    style={{
                      backgroundColor: '#fffbeb',
                      border: '1px solid #fde68a',
                      borderRadius: '10px',
                      padding: '14px'
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        marginBottom: '8px',
                        color: '#92400e',
                        fontWeight: 700,
                        fontSize: '13px'
                      }}
                    >
                      <Lock size={15} />
                      <span>
                        Universal Logout Complete — Revoked JTIs:{' '}
                        <code>{(logoutResult.revoked_jtis || []).join(', ') || 'none'}</code>
                      </span>
                    </div>
                    <pre
                      style={{
                        backgroundColor: '#0f172a',
                        color: '#fcd34d',
                        padding: '10px',
                        borderRadius: '6px',
                        fontSize: '11px',
                        overflowX: 'auto',
                        margin: 0
                      }}
                    >
                      {JSON.stringify(logoutResult.caep_event, null, 2)}
                    </pre>
                  </div>
                )}
              </div>
            )}
          </section>

          {/* RIGHT: Glass-Box State & Claims Inspector */}
          <aside style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {/* SCIM 2.0 Directory State */}
            <div
              style={{
                backgroundColor: '#ffffff',
                border: '1px solid var(--border-subtle)',
                borderRadius: '12px',
                padding: '18px',
                boxShadow: 'var(--shadow-sm)'
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: '10px'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
                  <ShieldCheck size={16} color="#059669" />
                  <h3 style={{ fontSize: '14px', fontWeight: 700 }}>
                    STATE_KV Directory (<code>lab1:dir:{sessionId}</code>)
                  </h3>
                </div>
                {scimRecord && (
                  <span
                    className={`badge ${scimRecord.status === 'ACTIVE' ? 'badge-emerald' : 'badge-crimson'}`}
                  >
                    {scimRecord.status}
                  </span>
                )}
              </div>
              {scimRecord ? (
                <pre
                  style={{
                    backgroundColor: '#0f172a',
                    color: '#e2e8f0',
                    padding: '12px',
                    borderRadius: '8px',
                    fontSize: '11px',
                    overflowX: 'auto',
                    margin: 0
                  }}
                >
                  {JSON.stringify(scimRecord, null, 2)}
                </pre>
              ) : (
                <p style={{ fontSize: '12.5px', color: 'var(--text-muted)' }}>
                  Provision a persona in Step 1 to write a SCIM 2.0 user record to Cloudflare{' '}
                  <code>STATE_KV</code>.
                </p>
              )}
            </div>

            {/* Decoded JWT Claims */}
            <div
              style={{
                backgroundColor: '#ffffff',
                border: '1px solid var(--border-subtle)',
                borderRadius: '12px',
                padding: '18px',
                boxShadow: 'var(--shadow-sm)'
              }}
            >
              <h3 style={{ fontSize: '14px', fontWeight: 700, marginBottom: '10px' }}>
                Decoded JWT Claims (Glass-Box Inspector)
              </h3>
              {activeDecodedClaims ? (
                <pre
                  style={{
                    backgroundColor: '#0f172a',
                    color: '#93c5fd',
                    padding: '12px',
                    borderRadius: '8px',
                    fontSize: '11px',
                    overflowX: 'auto',
                    margin: 0
                  }}
                >
                  {JSON.stringify(activeDecodedClaims, null, 2)}
                </pre>
              ) : (
                <p style={{ fontSize: '12.5px', color: 'var(--text-muted)' }}>
                  Minted WebCrypto HMAC-SHA256 JWT header and payload claims will appear here.
                </p>
              )}
            </div>
          </aside>
        </div>
      </main>

      {/* Bottom Shared Observability Drawer */}
      <ObservabilityBar spans={spans} onClear={() => setSpans([])} />
    </div>
  );
};
