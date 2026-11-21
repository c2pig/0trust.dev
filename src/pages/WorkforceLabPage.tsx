import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Cloud,
  KeyRound,
  LogOut,
  Mail,
  Play,
  RotateCcw,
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
  Lab1ProvisionData,
  Lab1TargetEndpoint
} from '../engine/lab1Client';
import { ObservabilityBar } from '../components/ObservabilityBar';

export interface WorkforceLabPageProps {
  onBackHome: () => void;
}

const STEP3_ENDPOINTS: {
  key: Lab1TargetEndpoint;
  method: string;
  path: string;
  label: string;
  requiredRole: string;
}[] = [
  {
    key: 'ledger_read',
    method: 'GET',
    path: '/api/v1/ledger/read',
    label: 'View Audit Ledger',
    requiredRole: 'Viewer'
  },
  {
    key: 'payment_create',
    method: 'POST',
    path: '/api/v1/payments/create',
    label: 'Create Payment Batch',
    requiredRole: 'Payment Creator'
  },
  {
    key: 'payment_approve',
    method: 'POST',
    path: '/api/v1/payments/approve',
    label: 'Approve Wire Release',
    requiredRole: 'Audit Approver'
  }
];

const PERSONAS: { id: Lab1PersonaId; name: string; department: string }[] = [
  { id: 'alex-chen', name: 'Alex Chen', department: 'Finance Ops' },
  { id: 'sarah-lin', name: 'Sarah Lin', department: 'Payments Eng' },
  { id: 'jordan-patel', name: 'Jordan Patel', department: 'Security Audit' }
];

const ALL_ROLES: Lab1Role[] = ['Viewer', 'Payment Creator', 'Audit Approver'];

const JUSTIFICATIONS = [
  'Emergency Q4 treasury wire audit (INC-4821)',
  'Investigate blocked vendor settlement',
  'SOC 2 privileged access verification'
];

const SCREEN_TITLES: Record<1 | 2 | 3, { title: string; subtitle: string }> = {
  1: {
    title: 'Assign Roles & Check Separation of Duties',
    subtitle: 'Pick a user and roles. Combining Payment Creator and Audit Approver is blocked automatically.'
  },
  2: {
    title: 'Request 15-Minute Admin Access',
    subtitle: 'Upgrade your base session into a temporary admin grant that expires automatically.'
  },
  3: {
    title: 'Test Access & Prove Instant Logout',
    subtitle: 'Call the protected API, trigger Universal Logout, then test the same token again.'
  }
};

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
  const [step1Status, setStep1Status] = useState<{ ok: boolean; text: string } | null>(null);
  const [sessionJwt, setSessionJwt] = useState<string>('');
  const [sessionClaims, setSessionClaims] = useState<Lab1DecodedJwt | null>(null);

  // Step 2 state
  const [presentedSessionToken, setPresentedSessionToken] = useState<string>('');
  const [showRawStep2, setShowRawStep2] = useState(false);
  const [justification, setJustification] = useState<string>(JUSTIFICATIONS[0]);
  const [step2Loading, setStep2Loading] = useState(false);
  const [step2Status, setStep2Status] = useState<{ ok: boolean; text: string } | null>(null);
  const [jitJwt, setJitJwt] = useState<string>('');
  const [jitClaims, setJitClaims] = useState<Lab1DecodedJwt | null>(null);
  const [jitRemainingSec, setJitRemainingSec] = useState<number>(0);
  const [isFastForwarded, setIsFastForwarded] = useState<boolean>(false);

  // Step 3 state
  const [presentedJitToken, setPresentedJitToken] = useState<string>('');
  const [showRawStep3, setShowRawStep3] = useState(false);
  const [step3Loading, setStep3Loading] = useState(false);
  const [endpointResults, setEndpointResults] = useState<
    Partial<Record<Lab1TargetEndpoint, { status: number; data: Lab1ProtectedData }>>
  >({});
  const [logoutResult, setLogoutResult] = useState<Lab1LogoutData | null>(null);

  // Progressive Disclosure Glass-Box & Observability
  const [glassBoxOpen, setGlassBoxOpen] = useState(false);
  const [scimRecord, setScimRecord] = useState<Lab1ScimRecord | null>(null);
  const [spans, setSpans] = useState<ObservabilitySpan[]>([]);

  const hasSodConflict =
    selectedRoles.includes('Payment Creator') && selectedRoles.includes('Audit Approver');

  useEffect(() => {
    fetchLab1Config().then(setLabConfig);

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
        setEntraTicket(ticket);
        setEntraIdentity({ oid, email });
        setEntraError(null);
      } else if (err) {
        setLabMode('entra-external-id');
        setEntraError(err);
      }
    }
  }, []);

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

  const handleResetLab = () => {
    setSessionId(createVisitorSessionId());
    setActiveStep(1);
    setPersonaId('alex-chen');
    setSelectedRoles(['Viewer', 'Payment Creator']);
    setStep1Status(null);
    setSessionJwt('');
    setSessionClaims(null);
    setPresentedSessionToken('');
    setShowRawStep2(false);
    setStep2Status(null);
    setJitJwt('');
    setJitClaims(null);
    setJitRemainingSec(0);
    setIsFastForwarded(false);
    setPresentedJitToken('');
    setShowRawStep3(false);
    setEndpointResults({});
    setLogoutResult(null);
    setScimRecord(null);
    setSpans([]);
  };

  const handleSwitchMode = (nextMode: 'sandbox' | 'entra-external-id') => {
    setLabMode(nextMode);
    setEntraError(null);
    handleResetLab();
  };

  const toggleRole = (role: Lab1Role) => {
    setStep1Status(null);
    setSelectedRoles((prev) =>
      prev.includes(role) ? prev.filter((r) => r !== role) : [...prev, role]
    );
  };

  const handleProvision = async () => {
    setStep1Loading(true);
    setStep1Status(null);

    const res = await callLab1Api<Lab1ProvisionData>('/api/lab1/login-provision', {
      sessionId,
      body: {
        personaId,
        roles: selectedRoles,
        mode: labMode,
        entra_ticket: entraTicket || undefined
      }
    });
    recordSpan(res.span);
    setStep1Loading(false);

    if (!res.ok || !res.data.session_jwt) {
      setStep1Status({
        ok: false,
        text: `HTTP ${res.status} · ${res.data.message || 'Provisioning rejected'}`
      });
      return;
    }

    setSessionJwt(res.data.session_jwt);
    setSessionClaims(res.data.decoded_claims || null);
    setPresentedSessionToken(res.data.session_jwt);
    if (res.data.scim_record) setScimRecord(res.data.scim_record);
    setStep1Status({
      ok: true,
      text: '✓ Base session created (scope: session:base · 0 APIs unlocked)'
    });
  };

  const handleTestBaseToken = async () => {
    setStep2Loading(true);
    const res = await callLab1Api<Lab1ProtectedData>('/api/lab1/protected-call', {
      sessionId,
      bearerToken: presentedSessionToken,
      body: { target_endpoint: 'ledger_read' }
    });
    recordSpan(res.span);
    setStep2Loading(false);
    setStep2Status({
      ok: false,
      text: `HTTP ${res.status} · ${res.data.message || 'Standing privilege denied (base session cannot access APIs).'}`
    });
  };

  const handleRequestJit = async () => {
    setStep2Loading(true);
    setStep2Status(null);
    setIsFastForwarded(false);

    const res = await callLab1Api<Lab1JitData>('/api/lab1/request-jit', {
      sessionId,
      bearerToken: presentedSessionToken,
      body: { justification, ttl_seconds: 900, mode: labMode }
    });
    recordSpan(res.span);
    setStep2Loading(false);

    if (!res.ok || !res.data.jit_jwt) {
      setStep2Status({
        ok: false,
        text: `HTTP ${res.status} · ${res.data.message || 'JIT request rejected'}`
      });
      return;
    }

    setJitJwt(res.data.jit_jwt);
    setJitClaims(res.data.decoded_claims || null);
    setJitRemainingSec(res.data.expires_in || 900);
    setPresentedJitToken(res.data.jit_jwt);
    if (res.data.scim_record) setScimRecord(res.data.scim_record);
    setStep2Status({ ok: true, text: '✓ Elevated for 15 minutes (scope: admin:temp)' });
  };

  const handleFastForward = () => {
    setIsFastForwarded(true);
    setJitRemainingSec(0);
    setStep2Status({ ok: false, text: 'Expired · Step 3 will reject with HTTP 401' });
  };

  const handleTestEndpoint = async (endpointKey: Lab1TargetEndpoint) => {
    setStep3Loading(true);
    const res = await callLab1Api<Lab1ProtectedData>('/api/lab1/protected-call', {
      sessionId,
      bearerToken: presentedJitToken,
      body: {
        target_endpoint: endpointKey,
        simulate_expired: isFastForwarded
      }
    });
    recordSpan(res.span);
    setStep3Loading(false);
    setEndpointResults((prev) => ({
      ...prev,
      [endpointKey]: { status: res.status, data: res.data }
    }));
  };

  const handleTestAllEndpoints = async () => {
    setStep3Loading(true);
    const results = await Promise.all(
      STEP3_ENDPOINTS.map(async (ep) => {
        const res = await callLab1Api<Lab1ProtectedData>('/api/lab1/protected-call', {
          sessionId,
          bearerToken: presentedJitToken,
          body: {
            target_endpoint: ep.key,
            simulate_expired: isFastForwarded
          }
        });
        return { key: ep.key, res };
      })
    );
    results.forEach(({ res }) => recordSpan(res.span));
    const nextMap: Partial<Record<Lab1TargetEndpoint, { status: number; data: Lab1ProtectedData }>> = {};
    results.forEach(({ key, res }) => {
      nextMap[key] = { status: res.status, data: res.data };
    });
    setEndpointResults(nextMap);
    setStep3Loading(false);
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
    setEndpointResults({});
    if (res.data.scim_record) setScimRecord(res.data.scim_record);
  };

  const isStep2Tampered = Boolean(sessionJwt) && presentedSessionToken.trim() !== sessionJwt;
  const isStep3Tampered = Boolean(jitJwt) && presentedJitToken.trim() !== jitJwt;
  const isRevoked = scimRecord?.status === 'REVOKED' || Boolean(logoutResult);
  const directoryStatusLabel = isRevoked ? 'REVOKED' : sessionJwt ? 'ACTIVE' : 'IDLE';
  const activeClaims = activeStep === 1 ? sessionClaims : jitClaims || sessionClaims;

  const canGoNext =
    (activeStep === 1 && Boolean(sessionJwt)) || (activeStep === 2 && Boolean(jitJwt));

  const step3Badge = isRevoked
    ? { label: 'REVOKED', bg: '#fef2f2', color: '#991b1b' }
    : isFastForwarded || jitRemainingSec === 0
      ? { label: 'EXPIRED', bg: '#fef3c7', color: '#92400e' }
      : { label: `ACTIVE · ${formatCountdown(jitRemainingSec)}`, bg: '#ecfdf5', color: '#065f46' };

  return (
    <div style={{ minHeight: '100vh', backgroundColor: 'var(--bg-canvas)', paddingBottom: '120px' }}>
      {/* Minimal Top Bar */}
      <header
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 40,
          backgroundColor: 'rgba(255,255,255,0.95)',
          backdropFilter: 'blur(10px)',
          borderBottom: '1px solid var(--border-subtle)',
          padding: '10px 24px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
          flexWrap: 'wrap'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <button
            type="button"
            className="btn"
            onClick={onBackHome}
            style={{ minHeight: '38px' }}
          >
            <ArrowLeft size={14} />
            <span>Portfolio</span>
          </button>
          <span style={{ fontSize: '15px', fontWeight: 700, color: 'var(--text-primary)' }}>
            Workforce Identity Lifecycle
          </span>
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
                minHeight: '32px',
                padding: '4px 10px',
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
              <span>Sandbox</span>
            </button>
            <button
              type="button"
              onClick={() => handleSwitchMode('entra-external-id')}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                minHeight: '32px',
                padding: '4px 10px',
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
              <span>Entra External ID</span>
            </button>
          </div>

          <button
            type="button"
            className="btn"
            onClick={handleResetLab}
            style={{ minHeight: '38px' }}
          >
            <RotateCcw size={14} />
            <span>Reset</span>
          </button>
        </div>
      </header>

      {/* Focused Single-Column Canvas */}
      <main style={{ maxWidth: '680px', margin: '0 auto', padding: '28px 20px' }}>
        {/* Subtle Progress Bar */}
        <div style={{ marginBottom: '18px' }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: '12px',
              marginBottom: '6px'
            }}
          >
            <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>
              Step {activeStep} of 3
            </span>
            <span style={{ color: 'var(--text-muted)' }}>
              {labMode === 'entra-external-id' ? 'Entra External ID' : 'Edge Sandbox'}
            </span>
          </div>
          <div
            style={{
              height: '4px',
              width: '100%',
              borderRadius: '999px',
              backgroundColor: 'var(--border-subtle)',
              overflow: 'hidden'
            }}
          >
            <div
              style={{
                height: '100%',
                width: `${(activeStep / 3) * 100}%`,
                backgroundColor: 'var(--accent-primary)',
                transition: 'width 0.25s ease'
              }}
            />
          </div>
        </div>

        {/* Live Auth Strip (4-Node Visual Flow + Morphing Token Passport) */}
        {(() => {
          const unlockedApiCount =
            (selectedRoles.length > 0 ? 1 : 0) +
            (selectedRoles.includes('Payment Creator') ? 1 : 0) +
            (selectedRoles.includes('Audit Approver') ? 1 : 0);

          const hop1State =
            step1Status && !step1Status.ok
              ? 'error'
              : sessionJwt
                ? 'ok'
                : 'idle';
          const hop2State = isRevoked
            ? 'error'
            : isFastForwarded
              ? 'warn'
              : jitJwt
                ? 'ok'
                : 'idle';
          const any401 = Object.values(endpointResults).some((r) => r?.status === 401);
          const any200 = Object.values(endpointResults).some((r) => r?.status === 200);
          const hop3State =
            isRevoked || any401 || (step2Status && !step2Status.ok && !jitJwt)
              ? 'error'
              : any200
                ? 'ok'
                : jitJwt && !isFastForwarded
                  ? 'ready'
                  : 'idle';

          const chipStyle = (st: 'idle' | 'ok' | 'warn' | 'error' | 'ready'): React.CSSProperties => {
            if (st === 'ok') return { backgroundColor: '#ecfdf5', borderColor: '#a7f3d0', color: '#065f46' };
            if (st === 'ready') return { backgroundColor: '#eff6ff', borderColor: '#bfdbfe', color: '#1e40af' };
            if (st === 'warn') return { backgroundColor: '#fef3c7', borderColor: '#fde68a', color: '#92400e' };
            if (st === 'error') return { backgroundColor: '#fef2f2', borderColor: '#fecaca', color: '#991b1b' };
            return { backgroundColor: '#f8fafc', borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' };
          };

          const passport = isRevoked
            ? {
                text: '🚫 Revoked · CAEP session-revoked · ⛔ 0/3 APIs',
                ...chipStyle('error')
              }
            : isFastForwarded
              ? {
                  text: '⏳ Expired JIT · 00:00 · ⛔ 0/3 APIs',
                  ...chipStyle('warn')
                }
              : jitJwt
                ? {
                    text: `⚡ JIT Pass · admin:temp · ⏱ ${formatCountdown(jitRemainingSec)} · 🔓 ${unlockedApiCount}/3 APIs`,
                    ...chipStyle('ok')
                  }
                : sessionJwt
                  ? {
                      text: '🪪 Base Pass · session:base · 🔒 0/3 APIs unlocked',
                      ...chipStyle('ready')
                    }
                  : {
                      text: '🪪 No token yet · Create a base session to begin',
                      ...chipStyle('idle')
                    };

          return (
            <div
              aria-label="Live Auth Flow Visualization"
              style={{
                backgroundColor: '#ffffff',
                border: '1px solid var(--border-subtle)',
                borderRadius: '14px',
                padding: '12px 14px',
                marginBottom: '14px',
                display: 'flex',
                flexDirection: 'column',
                gap: '10px',
                boxShadow: 'var(--shadow-sm)'
              }}
            >
              {/* 4-Node Hop Strip */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '6px',
                  flexWrap: 'wrap',
                  fontSize: '11.5px',
                  fontWeight: 700
                }}
              >
                <span
                  style={{
                    padding: '5px 10px',
                    borderRadius: '8px',
                    border: '1px solid',
                    ...chipStyle('ready')
                  }}
                >
                  👤 User
                </span>
                <span style={{ fontSize: '11px', color: hop1State === 'error' ? '#dc2626' : hop1State === 'ok' ? '#059669' : '#94a3b8' }}>
                  ──{hop1State === 'error' ? '✕ SoD' : hop1State === 'ok' ? '✓' : '·'}─►
                </span>
                <span
                  style={{
                    padding: '5px 10px',
                    borderRadius: '8px',
                    border: '1px solid',
                    ...chipStyle(hop1State)
                  }}
                >
                  🪪 IdP / SoD
                </span>
                <span style={{ fontSize: '11px', color: hop2State === 'error' ? '#dc2626' : hop2State === 'ok' ? '#059669' : '#94a3b8' }}>
                  ──{hop2State === 'error' ? '✕' : hop2State === 'ok' ? '✓' : '·'}─►
                </span>
                <span
                  style={{
                    padding: '5px 10px',
                    borderRadius: '8px',
                    border: '1px solid',
                    ...chipStyle(hop2State)
                  }}
                >
                  ⏱ JIT PAM
                </span>
                <span style={{ fontSize: '11px', color: hop3State === 'error' ? '#dc2626' : hop3State === 'ok' ? '#059669' : '#94a3b8' }}>
                  ──{hop3State === 'error' ? '✕' : hop3State === 'ok' ? '✓' : '·'}─►
                </span>
                <span
                  style={{
                    padding: '5px 10px',
                    borderRadius: '8px',
                    border: '1px solid',
                    ...chipStyle(hop3State)
                  }}
                >
                  🛡 APIs
                </span>
              </div>

              {/* Morphing Token Passport */}
              <div
                style={{
                  padding: '6px 10px',
                  borderRadius: '8px',
                  border: '1px solid',
                  fontSize: '11.5px',
                  fontFamily: 'var(--font-mono)',
                  fontWeight: 600,
                  backgroundColor: passport.backgroundColor,
                  borderColor: passport.borderColor,
                  color: passport.color
                }}
              >
                {passport.text}
              </div>
            </div>
          );
        })()}

        {/* Main Card */}
        <section
          style={{
            backgroundColor: '#ffffff',
            border: '1px solid var(--border-subtle)',
            borderRadius: '16px',
            padding: '26px',
            boxShadow: 'var(--shadow-sm)',
            display: 'flex',
            flexDirection: 'column',
            gap: '22px'
          }}
        >
          {/* Clean 2-Line Screen Header */}
          <div>
            <h1 style={{ fontSize: '19px', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '4px' }}>
              {SCREEN_TITLES[activeStep].title}
            </h1>
            <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
              {SCREEN_TITLES[activeStep].subtitle}
            </p>
          </div>

          {/* ==================== SCREEN 1 ==================== */}
          {activeStep === 1 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
              {labMode === 'entra-external-id' ? (
                <div>
                  {entraError && (
                    <div
                      style={{
                        marginBottom: '10px',
                        padding: '10px 12px',
                        borderRadius: '10px',
                        backgroundColor: '#fef2f2',
                        border: '1px solid #fecaca',
                        color: '#991b1b',
                        fontSize: '12.5px'
                      }}
                    >
                      Entra OIDC Notice: <code>{entraError}</code>
                    </div>
                  )}
                  {entraIdentity ? (
                    <div
                      style={{
                        padding: '12px 14px',
                        borderRadius: '10px',
                        backgroundColor: '#ecfdf5',
                        border: '1px solid #a7f3d0',
                        color: '#065f46',
                        fontSize: '12.5px',
                        fontFamily: 'var(--font-mono)'
                      }}
                    >
                      ✓ Verified · {entraIdentity.email} ({entraIdentity.oid.slice(0, 12)}…)
                    </div>
                  ) : labConfig?.entra_external_id_configured ? (
                    <a
                      href="/api/lab1/entra/login"
                      className="btn btn-dark"
                      style={{ minHeight: '42px' }}
                    >
                      <Mail size={15} />
                      <span>Sign in with Email OTP</span>
                    </a>
                  ) : (
                    <div
                      style={{
                        padding: '12px 14px',
                        borderRadius: '10px',
                        backgroundColor: '#eff6ff',
                        border: '1px solid #bfdbfe',
                        color: '#1e3a8a',
                        fontSize: '12.5px',
                        lineHeight: 1.5
                      }}
                    >
                      <strong>Entra External ID not configured yet:</strong> Add{' '}
                      <code>ENTRA_EXT_*</code> and <code>PRIVILEGED_GROUP_ID</code> secrets to
                      Cloudflare Pages, or switch to <strong>Sandbox</strong> above to test now.
                    </div>
                  )}
                </div>
              ) : (
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
                    gap: '10px'
                  }}
                >
                  {PERSONAS.map((p) => {
                    const active = personaId === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setPersonaId(p.id)}
                        style={{
                          textAlign: 'left',
                          minHeight: '52px',
                          padding: '11px 13px',
                          borderRadius: '10px',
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
                        <div style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>
                          {p.department}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Role Toggles */}
              <div>
                <div
                  style={{
                    fontSize: '12px',
                    fontWeight: 600,
                    color: 'var(--text-muted)',
                    marginBottom: '8px'
                  }}
                >
                  Roles
                </div>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
                    gap: '10px'
                  }}
                >
                  {ALL_ROLES.map((role) => {
                    const checked = selectedRoles.includes(role);
                    const isConflictRole = hasSodConflict && role === 'Audit Approver';
                    return (
                      <label
                        key={role}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '8px',
                          minHeight: '46px',
                          padding: '10px 12px',
                          borderRadius: '10px',
                          border: isConflictRole
                            ? '1px solid #fecaca'
                            : checked
                              ? '1px solid var(--accent-primary-border)'
                              : '1px solid var(--border-subtle)',
                          backgroundColor: isConflictRole ? '#fef2f2' : '#f8fafc',
                          cursor: 'pointer',
                          fontSize: '12.5px',
                          fontWeight: 600
                        }}
                      >
                        <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleRole(role)}
                          />
                          <span>{role}</span>
                        </span>
                        {isConflictRole && (
                          <span style={{ fontSize: '11px', fontWeight: 700, color: '#dc2626' }}>
                            SoD
                          </span>
                        )}
                      </label>
                    );
                  })}
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  disabled={
                    step1Loading || (labMode === 'entra-external-id' && !entraIdentity)
                  }
                  onClick={handleProvision}
                  className={hasSodConflict ? 'btn' : 'btn btn-primary'}
                  style={{
                    minHeight: '42px',
                    padding: '9px 18px',
                    borderRadius: '10px',
                    backgroundColor: hasSodConflict ? '#dc2626' : '#2563eb',
                    color: '#ffffff',
                    border: 'none',
                    opacity:
                      step1Loading || (labMode === 'entra-external-id' && !entraIdentity)
                        ? 0.45
                        : 1
                  }}
                >
                  {step1Loading
                    ? 'Provisioning…'
                    : hasSodConflict
                      ? 'Test SoD Policy (Blocked)'
                      : 'Create Base Session'}
                </button>
                {step1Status && (
                  <span
                    style={{
                      fontSize: '12.5px',
                      fontWeight: 600,
                      color: step1Status.ok ? '#059669' : '#dc2626'
                    }}
                  >
                    {step1Status.text}
                  </span>
                )}
              </div>
            </div>
          )}

          {/* ==================== SCREEN 2 ==================== */}
          {activeStep === 2 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div
                style={{
                  padding: '10px 14px',
                  borderRadius: '10px',
                  border: jitJwt && !isFastForwarded ? '1px solid #a7f3d0' : '1px solid var(--border-subtle)',
                  backgroundColor: jitJwt && !isFastForwarded ? '#ecfdf5' : '#f8fafc',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '10px',
                  flexWrap: 'wrap',
                  fontSize: '12px'
                }}
              >
                <span
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontWeight: 600,
                    color: isStep2Tampered
                      ? '#92400e'
                      : jitJwt && !isFastForwarded
                        ? '#065f46'
                        : '#475569'
                  }}
                >
                  {isStep2Tampered
                    ? '⚠ Modified token'
                    : jitJwt && !isFastForwarded
                      ? `🔓 Elevated (admin:temp · ${formatCountdown(jitRemainingSec)})`
                      : '🔒 Standing Access: None (session:base)'}
                </span>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  {isStep2Tampered && (
                    <button
                      type="button"
                      onClick={() => setPresentedSessionToken(sessionJwt)}
                      style={{
                        background: 'none',
                        border: 'none',
                        padding: 0,
                        color: '#059669',
                        fontWeight: 600,
                        cursor: 'pointer',
                        fontSize: '12px'
                      }}
                    >
                      Restore
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowRawStep2((v) => !v)}
                    style={{
                      background: 'none',
                      border: 'none',
                      padding: 0,
                      color: 'var(--text-muted)',
                      textDecoration: 'underline',
                      cursor: 'pointer',
                      fontSize: '12px'
                    }}
                  >
                    {showRawStep2 ? 'Hide raw token' : 'Edit raw token'}
                  </button>
                </div>
              </div>

              {showRawStep2 && (
                <textarea
                  rows={3}
                  value={presentedSessionToken}
                  onChange={(e) => setPresentedSessionToken(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '10px',
                    borderRadius: '10px',
                    border: '1px solid var(--border-strong)',
                    backgroundColor: '#f8fafc',
                    fontFamily: 'var(--font-mono)',
                    fontSize: '11.5px'
                  }}
                />
              )}

              <select
                value={justification}
                onChange={(e) => setJustification(e.target.value)}
                style={{
                  width: '100%',
                  minHeight: '42px',
                  padding: '9px 12px',
                  borderRadius: '10px',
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

              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  disabled={step2Loading}
                  onClick={handleRequestJit}
                  className="btn"
                  style={{
                    minHeight: '42px',
                    padding: '9px 18px',
                    borderRadius: '10px',
                    backgroundColor: '#2563eb',
                    color: '#ffffff',
                    border: 'none'
                  }}
                >
                  <KeyRound size={15} />
                  <span>{step2Loading ? 'Elevating…' : 'Elevate for 15 Minutes'}</span>
                </button>

                <button
                  type="button"
                  disabled={step2Loading}
                  onClick={handleTestBaseToken}
                  style={{
                    background: 'none',
                    border: 'none',
                    padding: 0,
                    color: 'var(--text-secondary)',
                    fontSize: '12.5px',
                    fontWeight: 600,
                    textDecoration: 'underline',
                    cursor: 'pointer'
                  }}
                >
                  Test Base Token (403)
                </button>

                {jitJwt && (
                  <>
                    <span
                      style={{
                        minHeight: '42px',
                        padding: '0 14px',
                        borderRadius: '10px',
                        border: isFastForwarded ? '1px solid #fde68a' : '1px solid #a7f3d0',
                        backgroundColor: isFastForwarded ? '#fef3c7' : '#ecfdf5',
                        color: isFastForwarded ? '#92400e' : '#065f46',
                        display: 'inline-flex',
                        alignItems: 'center',
                        fontFamily: 'var(--font-mono)',
                        fontSize: '13px',
                        fontWeight: 700
                      }}
                    >
                      {isFastForwarded ? '00:00 (EXPIRED)' : formatCountdown(jitRemainingSec)}
                    </span>

                    {!isFastForwarded && (
                      <button
                        type="button"
                        onClick={handleFastForward}
                        style={{
                          background: 'none',
                          border: 'none',
                          padding: 0,
                          color: '#92400e',
                          fontSize: '12.5px',
                          fontWeight: 600,
                          textDecoration: 'underline',
                          cursor: 'pointer'
                        }}
                      >
                        Simulate expiry
                      </button>
                    )}
                  </>
                )}
              </div>

              {step2Status && (
                <div
                  style={{
                    fontSize: '12.5px',
                    fontWeight: 600,
                    color: step2Status.ok ? '#059669' : '#dc2626'
                  }}
                >
                  {step2Status.text}
                </div>
              )}
            </div>
          )}

          {/* ==================== SCREEN 3 ==================== */}
          {activeStep === 3 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '10px',
                  flexWrap: 'wrap'
                }}
              >
                <span
                  style={{
                    fontSize: '12px',
                    fontFamily: 'var(--font-mono)',
                    color: isStep3Tampered ? '#92400e' : 'var(--text-muted)',
                    fontWeight: isStep3Tampered ? 600 : 400
                  }}
                >
                  {isStep3Tampered
                    ? '⚠ Modified token'
                    : `Roles: ${selectedRoles.join(', ')}`}
                </span>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <span
                    style={{
                      padding: '4px 10px',
                      borderRadius: '999px',
                      fontSize: '11.5px',
                      fontFamily: 'var(--font-mono)',
                      fontWeight: 700,
                      backgroundColor: step3Badge.bg,
                      color: step3Badge.color
                    }}
                  >
                    {step3Badge.label}
                  </span>
                  {isStep3Tampered && (
                    <button
                      type="button"
                      onClick={() => setPresentedJitToken(jitJwt)}
                      style={{
                        background: 'none',
                        border: 'none',
                        padding: 0,
                        color: '#059669',
                        fontWeight: 600,
                        cursor: 'pointer',
                        fontSize: '12px'
                      }}
                    >
                      Restore
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowRawStep3((v) => !v)}
                    style={{
                      background: 'none',
                      border: 'none',
                      padding: 0,
                      color: 'var(--text-muted)',
                      textDecoration: 'underline',
                      cursor: 'pointer',
                      fontSize: '12px'
                    }}
                  >
                    {showRawStep3 ? 'Hide raw token' : 'Edit raw token'}
                  </button>
                </div>
              </div>

              {showRawStep3 && (
                <textarea
                  rows={3}
                  value={presentedJitToken}
                  onChange={(e) => setPresentedJitToken(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '10px',
                    borderRadius: '10px',
                    border: '1px solid var(--border-strong)',
                    backgroundColor: '#f8fafc',
                    fontFamily: 'var(--font-mono)',
                    fontSize: '11.5px'
                  }}
                />
              )}

              {/* 3-Endpoint Enforcement Matrix */}
              <div
                style={{
                  border: '1px solid var(--border-subtle)',
                  borderRadius: '12px',
                  overflow: 'hidden'
                }}
              >
                {STEP3_ENDPOINTS.map((ep, idx) => {
                  const res = endpointResults[ep.key];
                  const pill = !res
                    ? { text: '—', bg: '#f1f5f9', color: '#64748b' }
                    : res.status === 200
                      ? { text: '200 Allowed', bg: '#ecfdf5', color: '#065f46' }
                      : res.status === 403
                        ? { text: '403 Forbidden', bg: '#fef3c7', color: '#92400e' }
                        : { text: `401 ${res.data.error === 'TOKEN_EXPIRED' ? 'Expired' : 'Revoked'}`, bg: '#fef2f2', color: '#991b1b' };

                  return (
                    <div
                      key={ep.key}
                      style={{
                        padding: '12px 14px',
                        backgroundColor: '#ffffff',
                        borderTop: idx === 0 ? 'none' : '1px solid var(--border-subtle)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '10px',
                        flexWrap: 'wrap'
                      }}
                    >
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                          <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)' }}>
                            {ep.label}
                          </span>
                          <span
                            style={{
                              fontSize: '11px',
                              padding: '1px 7px',
                              borderRadius: '4px',
                              backgroundColor: '#f1f5f9',
                              color: '#475569',
                              fontWeight: 600
                            }}
                          >
                            Requires {ep.requiredRole}
                          </span>
                        </div>
                        <div
                          style={{
                            fontSize: '11.5px',
                            fontFamily: 'var(--font-mono)',
                            color: 'var(--text-muted)',
                            marginTop: '2px'
                          }}
                        >
                          {ep.method} {ep.path}
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span
                          style={{
                            padding: '4px 9px',
                            borderRadius: '999px',
                            fontSize: '11.5px',
                            fontFamily: 'var(--font-mono)',
                            fontWeight: 700,
                            backgroundColor: pill.bg,
                            color: pill.color
                          }}
                        >
                          {pill.text}
                        </span>
                        <button
                          type="button"
                          disabled={step3Loading}
                          onClick={() => handleTestEndpoint(ep.key)}
                          className="btn"
                          style={{ minHeight: '34px', padding: '4px 12px', fontSize: '12px' }}
                        >
                          Test
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  disabled={step3Loading}
                  onClick={handleTestAllEndpoints}
                  className="btn"
                  style={{
                    minHeight: '42px',
                    padding: '9px 18px',
                    borderRadius: '10px',
                    backgroundColor: '#2563eb',
                    color: '#ffffff',
                    border: 'none'
                  }}
                >
                  <Play size={14} />
                  <span>Test All Endpoints</span>
                </button>

                <button
                  type="button"
                  disabled={step3Loading}
                  onClick={handleUniversalLogout}
                  className="btn"
                  style={{
                    minHeight: '42px',
                    padding: '9px 16px',
                    borderRadius: '10px',
                    backgroundColor: '#fef2f2',
                    borderColor: '#fecaca',
                    color: '#991b1b'
                  }}
                >
                  <LogOut size={14} />
                  <span>Universal Logout</span>
                </button>
              </div>

              {logoutResult && Object.keys(endpointResults).length === 0 && (
                <div
                  style={{
                    padding: '12px 14px',
                    borderRadius: '10px',
                    border: '1px solid #fde68a',
                    backgroundColor: '#fef3c7',
                    color: '#92400e',
                    fontSize: '12.5px'
                  }}
                >
                  <strong>Session Revoked:</strong> Click <em>Test All Endpoints</em> again to verify
                  every endpoint now rejects the token with HTTP 401.
                </div>
              )}
            </div>
          )}

          {/* Collapsible Glass-Box Inspector */}
          <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '14px' }}>
            <button
              type="button"
              onClick={() => setGlassBoxOpen((v) => !v)}
              style={{
                width: '100%',
                minHeight: '34px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                background: 'none',
                border: 'none',
                padding: 0,
                fontSize: '12px',
                color: 'var(--text-muted)',
                cursor: 'pointer',
                fontFamily: 'inherit'
              }}
            >
              <span>Inspect Directory &amp; Token Claims</span>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  fontFamily: 'var(--font-mono)'
                }}
              >
                <span>{directoryStatusLabel}</span>
                {glassBoxOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
              </span>
            </button>

            {glassBoxOpen && (
              <div
                style={{
                  marginTop: '12px',
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                  gap: '12px'
                }}
              >
                <pre
                  style={{
                    backgroundColor: '#0f172a',
                    color: '#e2e8f0',
                    padding: '12px',
                    borderRadius: '10px',
                    fontSize: '11px',
                    overflowX: 'auto',
                    margin: 0
                  }}
                >
                  {JSON.stringify(scimRecord || { status: 'IDLE' }, null, 2)}
                </pre>
                <pre
                  style={{
                    backgroundColor: '#0f172a',
                    color: '#93c5fd',
                    padding: '12px',
                    borderRadius: '10px',
                    fontSize: '11px',
                    overflowX: 'auto',
                    margin: 0
                  }}
                >
                  {JSON.stringify(activeClaims || { info: 'No token yet' }, null, 2)}
                </pre>
              </div>
            )}
          </div>

          {/* Clean < Previous | Dots | Next > Footer */}
          <div
            style={{
              borderTop: '1px solid var(--border-subtle)',
              paddingTop: '16px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between'
            }}
          >
            <button
              type="button"
              className="btn"
              disabled={activeStep === 1}
              onClick={() => setActiveStep((s) => (s > 1 ? ((s - 1) as 1 | 2 | 3) : s))}
              style={{ minHeight: '40px', opacity: activeStep === 1 ? 0.35 : 1 }}
            >
              ← Previous
            </button>

            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              {[1, 2, 3].map((dot) => (
                <span
                  key={dot}
                  style={{
                    width: activeStep === dot ? '9px' : '7px',
                    height: activeStep === dot ? '9px' : '7px',
                    borderRadius: '999px',
                    backgroundColor:
                      activeStep === dot ? 'var(--accent-primary)' : 'var(--border-strong)'
                  }}
                />
              ))}
            </div>

            <button
              type="button"
              className="btn btn-dark"
              disabled={!canGoNext}
              onClick={() => setActiveStep((s) => (s < 3 ? ((s + 1) as 1 | 2 | 3) : s))}
              style={{ minHeight: '40px', opacity: canGoNext ? 1 : 0.35 }}
            >
              Next →
            </button>
          </div>
        </section>
      </main>

      <ObservabilityBar spans={spans} onClear={() => setSpans([])} />
    </div>
  );
};
