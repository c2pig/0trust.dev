import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Clock,
  Cloud,
  KeyRound,
  Lock,
  LogOut,
  Mail,
  Play,
  RotateCcw,
  Shield,
  User,
  Zap
} from 'lucide-react';
import {
  WorkforceJourneyDecodedJwt,
  WorkforceJourneyPersonaId,
  WorkforceJourneyRole,
  WorkforceJourneyScimRecord,
  ObservabilitySpan
} from '../types';
import {
  callWorkforceJourneyApi,
  createVisitorSessionId,
  fetchWorkforceJourneyConfig,
  WorkforceJourneyConfig,
  WorkforceJourneyJitData,
  WorkforceJourneyLogoutData,
  WorkforceJourneyProtectedData,
  WorkforceJourneyProvisionData,
  WorkforceJourneyTargetEndpoint
} from '../engine/workforceJourneyClient';
import { ObservabilityBar } from '../components/ObservabilityBar';

export interface WorkforceLabPageProps {
  onBackHome: () => void;
}

const STEP3_ENDPOINTS: {
  key: WorkforceJourneyTargetEndpoint;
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

const PERSONAS: { id: WorkforceJourneyPersonaId; name: string; department: string }[] = [
  { id: 'alex-chen', name: 'Alex Chen', department: 'Finance Ops' },
  { id: 'sarah-lin', name: 'Sarah Lin', department: 'Payments Eng' },
  { id: 'jordan-patel', name: 'Jordan Patel', department: 'Security Audit' }
];

const ALL_ROLES: WorkforceJourneyRole[] = ['Viewer', 'Payment Creator', 'Audit Approver'];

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
    subtitle: 'Verify role-based permissions across endpoints, then revoke the session mid-flight.'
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
  const [labConfig, setLabConfig] = useState<WorkforceJourneyConfig | null>(null);
  const [entraTicket, setEntraTicket] = useState<string>('');
  const [entraIdentity, setEntraIdentity] = useState<{ oid: string; email: string } | null>(null);
  const [entraError, setEntraError] = useState<string | null>(null);

  // Step 1 state
  const [personaId, setPersonaId] = useState<WorkforceJourneyPersonaId>('alex-chen');
  const [selectedRoles, setSelectedRoles] = useState<WorkforceJourneyRole[]>(['Viewer', 'Payment Creator']);
  const [step1Loading, setStep1Loading] = useState(false);
  const [step1Status, setStep1Status] = useState<{ ok: boolean; text: string } | null>(null);
  const [sessionJwt, setSessionJwt] = useState<string>('');
  const [sessionClaims, setSessionClaims] = useState<WorkforceJourneyDecodedJwt | null>(null);

  // Step 2 state
  const [presentedSessionToken, setPresentedSessionToken] = useState<string>('');
  const [showRawStep2, setShowRawStep2] = useState(false);
  const [justification, setJustification] = useState<string>(JUSTIFICATIONS[0]);
  const [step2Loading, setStep2Loading] = useState(false);
  const [step2Status, setStep2Status] = useState<{ ok: boolean; text: string } | null>(null);
  const [jitJwt, setJitJwt] = useState<string>('');
  const [jitClaims, setJitClaims] = useState<WorkforceJourneyDecodedJwt | null>(null);
  const [jitRemainingSec, setJitRemainingSec] = useState<number>(0);
  const [isFastForwarded, setIsFastForwarded] = useState<boolean>(false);

  // Step 3 state
  const [presentedJitToken, setPresentedJitToken] = useState<string>('');
  const [showRawStep3, setShowRawStep3] = useState(false);
  const [step3Loading, setStep3Loading] = useState(false);
  const [endpointResults, setEndpointResults] = useState<
    Partial<Record<WorkforceJourneyTargetEndpoint, { status: number; data: WorkforceJourneyProtectedData }>>
  >({});
  const [logoutResult, setLogoutResult] = useState<WorkforceJourneyLogoutData | null>(null);

  // Progressive Disclosure Glass-Box & Observability
  const [glassBoxOpen, setGlassBoxOpen] = useState(false);
  const [scimRecord, setScimRecord] = useState<WorkforceJourneyScimRecord | null>(null);
  const [spans, setSpans] = useState<ObservabilitySpan[]>([]);

  const hasSodConflict =
    selectedRoles.includes('Payment Creator') && selectedRoles.includes('Audit Approver');

  useEffect(() => {
    fetchWorkforceJourneyConfig().then(setLabConfig);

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

  const toggleRole = (role: WorkforceJourneyRole) => {
    setStep1Status(null);
    setSelectedRoles((prev) =>
      prev.includes(role) ? prev.filter((r) => r !== role) : [...prev, role]
    );
  };

  const handleProvision = async () => {
    setStep1Loading(true);
    setStep1Status(null);

    const res = await callWorkforceJourneyApi<WorkforceJourneyProvisionData>('/api/workforce-journey/login-provision', {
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
      text: 'Base session created (0 APIs unlocked)'
    });
  };

  const handleTestBaseToken = async () => {
    setStep2Loading(true);
    const res = await callWorkforceJourneyApi<WorkforceJourneyProtectedData>('/api/workforce-journey/protected-call', {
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

    const res = await callWorkforceJourneyApi<WorkforceJourneyJitData>('/api/workforce-journey/request-jit', {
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
    setStep2Status({ ok: true, text: 'Elevated for 15 minutes (scope: admin:temp)' });
  };

  const handleFastForward = () => {
    setIsFastForwarded(true);
    setJitRemainingSec(0);
    setStep2Status({ ok: false, text: 'Expired · Step 3 will reject with HTTP 401' });
  };

  const handleTestEndpoint = async (endpointKey: WorkforceJourneyTargetEndpoint) => {
    setStep3Loading(true);
    const res = await callWorkforceJourneyApi<WorkforceJourneyProtectedData>('/api/workforce-journey/protected-call', {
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
        const res = await callWorkforceJourneyApi<WorkforceJourneyProtectedData>('/api/workforce-journey/protected-call', {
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
    const nextMap: Partial<Record<WorkforceJourneyTargetEndpoint, { status: number; data: WorkforceJourneyProtectedData }>> = {};
    results.forEach(({ key, res }) => {
      nextMap[key] = { status: res.status, data: res.data };
    });
    setEndpointResults(nextMap);
    setStep3Loading(false);
  };

  const handleUniversalLogout = async () => {
    setStep3Loading(true);
    const res = await callWorkforceJourneyApi<WorkforceJourneyLogoutData>('/api/workforce-journey/logout', {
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

  const unlockedApiCount =
    (selectedRoles.length > 0 ? 1 : 0) +
    (selectedRoles.includes('Payment Creator') ? 1 : 0) +
    (selectedRoles.includes('Audit Approver') ? 1 : 0);

  const hop1State = step1Status && !step1Status.ok ? 'error' : sessionJwt ? 'ok' : 'idle';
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

  const nodeStyle = (st: 'idle' | 'ok' | 'warn' | 'error' | 'ready'): React.CSSProperties => {
    const base: React.CSSProperties = {
      display: 'inline-flex',
      alignItems: 'center',
      gap: '5px',
      padding: '4px 8px',
      borderRadius: '6px',
      border: '1px solid',
      fontSize: '11.5px',
      fontWeight: 600,
      transition: 'all 0.15s ease'
    };
    if (st === 'ok') return { ...base, backgroundColor: '#ecfdf5', borderColor: '#a7f3d0', color: '#065f46' };
    if (st === 'ready') return { ...base, backgroundColor: '#eff6ff', borderColor: '#bfdbfe', color: '#1e40af' };
    if (st === 'warn') return { ...base, backgroundColor: '#fef3c7', borderColor: '#fde68a', color: '#92400e' };
    if (st === 'error') return { ...base, backgroundColor: '#fef2f2', borderColor: '#fecaca', color: '#991b1b' };
    return { ...base, backgroundColor: '#f8fafc', borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' };
  };

  const passport = isRevoked
    ? { text: 'Revoked · CAEP session-revoked · 0/3 APIs', scope: 'REVOKED', dot: '#dc2626' }
    : isFastForwarded
      ? { text: 'Expired JIT · 00:00 · 0/3 APIs', scope: 'EXPIRED', dot: '#d97706' }
      : jitJwt
        ? {
            text: `JIT Pass · ${formatCountdown(jitRemainingSec)} · ${unlockedApiCount}/3 APIs unlocked`,
            scope: 'admin:temp',
            dot: '#059669'
          }
        : sessionJwt
          ? { text: 'Base Pass · Standing Access: None (0/3 APIs)', scope: 'session:base', dot: '#2563eb' }
          : { text: 'No token yet — create a base session to begin', scope: '', dot: '#94a3b8' };

  return (
    <div style={{ minHeight: '100vh', backgroundColor: 'var(--bg-canvas)', paddingBottom: '76px' }}>
      {/* Compact Top Navigation */}
      <header
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 40,
          backgroundColor: 'rgba(255,255,255,0.95)',
          backdropFilter: 'blur(10px)',
          borderBottom: '1px solid var(--border-subtle)',
          padding: '8px 20px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '10px',
          flexWrap: 'wrap'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <button
            type="button"
            className="btn"
            onClick={onBackHome}
            style={{ height: '32px', padding: '0 10px', fontSize: '12px' }}
          >
            <ArrowLeft size={13} />
            <span>Portfolio</span>
          </button>
          <span
            style={{
              fontSize: '14px',
              fontWeight: 600,
              letterSpacing: '-0.015em',
              color: 'var(--text-primary)'
            }}
          >
            Workforce Identity Lifecycle
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <div
            role="group"
            aria-label="Execution Mode"
            style={{
              display: 'inline-flex',
              padding: '2px',
              borderRadius: '7px',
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
                height: '28px',
                padding: '0 10px',
                borderRadius: '5px',
                border: 'none',
                fontSize: '12px',
                fontWeight: 500,
                cursor: 'pointer',
                backgroundColor: labMode === 'sandbox' ? '#ffffff' : 'transparent',
                color: labMode === 'sandbox' ? 'var(--text-primary)' : 'var(--text-muted)',
                boxShadow: labMode === 'sandbox' ? 'var(--shadow-sm)' : 'none',
                fontFamily: 'inherit'
              }}
            >
              <Zap size={12} color="#059669" />
              <span>Sandbox</span>
            </button>
            <button
              type="button"
              onClick={() => handleSwitchMode('entra-external-id')}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                height: '28px',
                padding: '0 10px',
                borderRadius: '5px',
                border: 'none',
                fontSize: '12px',
                fontWeight: 500,
                cursor: 'pointer',
                backgroundColor: labMode === 'entra-external-id' ? '#ffffff' : 'transparent',
                color: labMode === 'entra-external-id' ? '#1d4ed8' : 'var(--text-muted)',
                boxShadow: labMode === 'entra-external-id' ? 'var(--shadow-sm)' : 'none',
                fontFamily: 'inherit'
              }}
            >
              <Cloud size={12} color="#2563eb" />
              <span>Entra External ID</span>
            </button>
          </div>

          <button
            type="button"
            className="btn"
            onClick={handleResetLab}
            style={{ height: '32px', padding: '0 10px', fontSize: '12px' }}
          >
            <RotateCcw size={12} />
            <span>Reset</span>
          </button>
        </div>
      </header>

      {/* Compact Single-Column Workspace */}
      <main style={{ maxWidth: '672px', margin: '0 auto', padding: '16px 16px 24px' }}>
        {/* Unified Progress + Live Auth Strip + Token Passport */}
        <section
          aria-label="Live Auth Flow"
          style={{
            backgroundColor: '#ffffff',
            border: '1px solid var(--border-subtle)',
            borderRadius: '12px',
            padding: '10px 14px',
            marginBottom: '10px',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
            boxShadow: 'var(--shadow-sm)'
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '8px',
              flexWrap: 'wrap'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '5px', flexWrap: 'wrap' }}>
              <span style={nodeStyle('ready')}>
                <User size={12} />
                <span>User</span>
              </span>
              <span style={{ fontSize: '11px', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>
                {hop1State === 'error' ? '403' : hop1State === 'ok' ? 'ok' : ''}→
              </span>
              <span style={nodeStyle(hop1State)}>
                <Lock size={12} />
                <span>IdP / SoD</span>
              </span>
              <span style={{ fontSize: '11px', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>
                {hop2State === 'error' ? 'rev' : hop2State === 'ok' ? '15m' : ''}→
              </span>
              <span style={nodeStyle(hop2State)}>
                <Clock size={12} />
                <span>JIT PAM</span>
              </span>
              <span style={{ fontSize: '11px', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>
                {hop3State === 'error' ? 'blk' : hop3State === 'ok' ? '200' : ''}→
              </span>
              <span style={nodeStyle(hop3State)}>
                <Shield size={12} />
                <span>APIs</span>
              </span>
            </div>

            <span style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)' }}>
              Step {activeStep} / 3
            </span>
          </div>

          <div
            style={{
              height: '3px',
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

          <div
            style={{
              padding: '5px 10px',
              borderRadius: '7px',
              border: '1px solid var(--border-subtle)',
              backgroundColor: '#f8fafc',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '8px',
              flexWrap: 'wrap',
              fontSize: '11.5px',
              fontFamily: 'var(--font-mono)',
              fontVariantNumeric: 'tabular-nums',
              color: 'var(--text-secondary)'
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '7px' }}>
              <span
                style={{
                  width: '7px',
                  height: '7px',
                  borderRadius: '999px',
                  backgroundColor: passport.dot,
                  flexShrink: 0
                }}
              />
              <span>{passport.text}</span>
            </span>
            {passport.scope && (
              <span
                style={{
                  fontSize: '10.5px',
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em',
                  color: 'var(--text-muted)'
                }}
              >
                {passport.scope}
              </span>
            )}
          </div>
        </section>

        {/* Compact Main Card */}
        <section
          style={{
            backgroundColor: '#ffffff',
            border: '1px solid var(--border-subtle)',
            borderRadius: '12px',
            padding: '18px 20px',
            boxShadow: 'var(--shadow-sm)',
            display: 'flex',
            flexDirection: 'column',
            gap: '16px'
          }}
        >
          <div>
            <h1
              style={{
                fontSize: '16px',
                fontWeight: 600,
                letterSpacing: '-0.015em',
                color: 'var(--text-primary)',
                marginBottom: '2px'
              }}
            >
              {SCREEN_TITLES[activeStep].title}
            </h1>
            <p style={{ fontSize: '12.5px', color: 'var(--text-muted)' }}>
              {SCREEN_TITLES[activeStep].subtitle}
            </p>
          </div>

          {/* ==================== SCREEN 1 ==================== */}
          {activeStep === 1 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {labMode === 'entra-external-id' ? (
                <div>
                  {entraError && (
                    <div
                      style={{
                        marginBottom: '8px',
                        padding: '8px 10px',
                        borderRadius: '8px',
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
                        padding: '8px 12px',
                        borderRadius: '8px',
                        backgroundColor: '#ecfdf5',
                        border: '1px solid #a7f3d0',
                        color: '#065f46',
                        fontSize: '12px',
                        fontFamily: 'var(--font-mono)'
                      }}
                    >
                      Verified · {entraIdentity.email} ({entraIdentity.oid.slice(0, 12)}…)
                    </div>
                  ) : labConfig?.entra_external_id_configured ? (
                    <a
                      href="/api/workforce-journey/entra/login"
                      className="btn btn-dark"
                      style={{ height: '36px', fontSize: '12.5px' }}
                    >
                      <Mail size={14} />
                      <span>Sign in with Email OTP</span>
                    </a>
                  ) : (
                    <div
                      style={{
                        padding: '10px 12px',
                        borderRadius: '8px',
                        backgroundColor: '#eff6ff',
                        border: '1px solid #bfdbfe',
                        color: '#1e3a8a',
                        fontSize: '12px',
                        lineHeight: 1.45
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
                    gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                    gap: '8px'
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
                          padding: '9px 11px',
                          borderRadius: '8px',
                          border: active
                            ? '1.5px solid var(--accent-primary)'
                            : '1px solid var(--border-subtle)',
                          backgroundColor: active ? '#eff6ff' : '#f8fafc',
                          cursor: 'pointer',
                          fontFamily: 'inherit',
                          transition: 'all 0.15s ease'
                        }}
                      >
                        <div style={{ fontSize: '12.5px', fontWeight: 600, color: 'var(--text-primary)' }}>
                          {p.name}
                        </div>
                        <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                          {p.department}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              <div>
                <div
                  style={{
                    fontSize: '11.5px',
                    fontWeight: 500,
                    color: 'var(--text-muted)',
                    marginBottom: '6px'
                  }}
                >
                  Eligible Roles
                </div>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                    gap: '8px'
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
                          height: '36px',
                          padding: '0 10px',
                          borderRadius: '8px',
                          border: isConflictRole
                            ? '1px solid #fecaca'
                            : checked
                              ? '1px solid var(--accent-primary-border)'
                              : '1px solid var(--border-subtle)',
                          backgroundColor: isConflictRole ? '#fef2f2' : '#f8fafc',
                          cursor: 'pointer',
                          fontSize: '12px',
                          fontWeight: 500
                        }}
                      >
                        <span style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleRole(role)}
                          />
                          <span>{role}</span>
                        </span>
                        {isConflictRole && (
                          <span style={{ fontSize: '10.5px', fontWeight: 700, color: '#dc2626' }}>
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
                  className="btn"
                  style={{
                    height: '36px',
                    padding: '0 16px',
                    borderRadius: '8px',
                    backgroundColor: hasSodConflict ? '#dc2626' : '#2563eb',
                    color: '#ffffff',
                    border: 'none',
                    fontSize: '12.5px',
                    fontWeight: 600,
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
                      fontSize: '12px',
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
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div
                style={{
                  padding: '8px 12px',
                  borderRadius: '8px',
                  border:
                    jitJwt && !isFastForwarded
                      ? '1px solid #a7f3d0'
                      : '1px solid var(--border-subtle)',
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
                    fontVariantNumeric: 'tabular-nums',
                    fontWeight: 600,
                    color: isStep2Tampered
                      ? '#92400e'
                      : jitJwt && !isFastForwarded
                        ? '#065f46'
                        : '#475569'
                  }}
                >
                  {isStep2Tampered
                    ? 'Modified token'
                    : jitJwt && !isFastForwarded
                      ? `Elevated (admin:temp · ${formatCountdown(jitRemainingSec)})`
                      : 'Standing Access: None (session:base)'}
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
                  rows={2}
                  value={presentedSessionToken}
                  onChange={(e) => setPresentedSessionToken(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '8px 10px',
                    borderRadius: '8px',
                    border: '1px solid var(--border-strong)',
                    backgroundColor: '#f8fafc',
                    fontFamily: 'var(--font-mono)',
                    fontSize: '11px'
                  }}
                />
              )}

              <select
                value={justification}
                onChange={(e) => setJustification(e.target.value)}
                style={{
                  width: '100%',
                  height: '36px',
                  padding: '0 10px',
                  borderRadius: '8px',
                  border: '1px solid var(--border-strong)',
                  backgroundColor: '#ffffff',
                  fontSize: '12.5px'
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
                    height: '36px',
                    padding: '0 16px',
                    borderRadius: '8px',
                    backgroundColor: '#2563eb',
                    color: '#ffffff',
                    border: 'none',
                    fontSize: '12.5px',
                    fontWeight: 600
                  }}
                >
                  <KeyRound size={14} />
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
                    fontSize: '12px',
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
                        height: '36px',
                        padding: '0 12px',
                        borderRadius: '8px',
                        border: isFastForwarded ? '1px solid #fde68a' : '1px solid #a7f3d0',
                        backgroundColor: isFastForwarded ? '#fef3c7' : '#ecfdf5',
                        color: isFastForwarded ? '#92400e' : '#065f46',
                        display: 'inline-flex',
                        alignItems: 'center',
                        fontFamily: 'var(--font-mono)',
                        fontVariantNumeric: 'tabular-nums',
                        fontSize: '12.5px',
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
                          fontSize: '12px',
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
                    fontSize: '12px',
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
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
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
                    ? 'Modified token'
                    : `Roles: ${selectedRoles.join(', ')}`}
                </span>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <span
                    style={{
                      padding: '2px 8px',
                      borderRadius: '999px',
                      fontSize: '11px',
                      fontFamily: 'var(--font-mono)',
                      fontVariantNumeric: 'tabular-nums',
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
                  rows={2}
                  value={presentedJitToken}
                  onChange={(e) => setPresentedJitToken(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '8px 10px',
                    borderRadius: '8px',
                    border: '1px solid var(--border-strong)',
                    backgroundColor: '#f8fafc',
                    fontFamily: 'var(--font-mono)',
                    fontSize: '11px'
                  }}
                />
              )}

              {/* Compact 3-Endpoint Enforcement Matrix */}
              <div
                style={{
                  border: '1px solid var(--border-subtle)',
                  borderRadius: '10px',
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
                        : {
                            text: `401 ${res.data.error === 'TOKEN_EXPIRED' ? 'Expired' : 'Revoked'}`,
                            bg: '#fef2f2',
                            color: '#991b1b'
                          };

                  return (
                    <div
                      key={ep.key}
                      style={{
                        padding: '8px 12px',
                        backgroundColor: '#f8fafc',
                        borderTop: idx === 0 ? 'none' : '1px solid var(--border-subtle)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '8px',
                        flexWrap: 'wrap'
                      }}
                    >
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                          <span style={{ fontSize: '12.5px', fontWeight: 600, color: 'var(--text-primary)' }}>
                            {ep.label}
                          </span>
                          <span
                            style={{
                              fontSize: '10.5px',
                              padding: '1px 6px',
                              borderRadius: '4px',
                              backgroundColor: '#e2e8f0',
                              color: '#475569',
                              fontWeight: 500
                            }}
                          >
                            {ep.requiredRole}
                          </span>
                        </div>
                        <div
                          style={{
                            fontSize: '11px',
                            fontFamily: 'var(--font-mono)',
                            color: 'var(--text-muted)'
                          }}
                        >
                          {ep.method} {ep.path}
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span
                          style={{
                            padding: '2px 8px',
                            borderRadius: '999px',
                            fontSize: '11px',
                            fontFamily: 'var(--font-mono)',
                            fontVariantNumeric: 'tabular-nums',
                            fontWeight: 600,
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
                          style={{ height: '28px', padding: '0 10px', fontSize: '11.5px' }}
                        >
                          Test
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  disabled={step3Loading}
                  onClick={handleTestAllEndpoints}
                  className="btn"
                  style={{
                    height: '36px',
                    padding: '0 16px',
                    borderRadius: '8px',
                    backgroundColor: '#2563eb',
                    color: '#ffffff',
                    border: 'none',
                    fontSize: '12.5px',
                    fontWeight: 600
                  }}
                >
                  <Play size={13} />
                  <span>Test All Endpoints</span>
                </button>

                <button
                  type="button"
                  disabled={step3Loading}
                  onClick={handleUniversalLogout}
                  className="btn"
                  style={{
                    height: '36px',
                    padding: '0 14px',
                    borderRadius: '8px',
                    backgroundColor: '#fef2f2',
                    borderColor: '#fecaca',
                    color: '#991b1b',
                    fontSize: '12.5px',
                    fontWeight: 600
                  }}
                >
                  <LogOut size={13} />
                  <span>Universal Logout</span>
                </button>
              </div>

              {logoutResult && Object.keys(endpointResults).length === 0 && (
                <div
                  style={{
                    padding: '8px 12px',
                    borderRadius: '8px',
                    border: '1px solid #fde68a',
                    backgroundColor: '#fef3c7',
                    color: '#92400e',
                    fontSize: '12px'
                  }}
                >
                  <strong>Session Revoked:</strong> Click <em>Test All Endpoints</em> again to verify
                  HTTP 401.
                </div>
              )}
            </div>
          )}

          {/* Collapsible Glass-Box Inspector */}
          <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '10px' }}>
            <button
              type="button"
              onClick={() => setGlassBoxOpen((v) => !v)}
              style={{
                width: '100%',
                height: '28px',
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
                  fontSize: '11px',
                  fontFamily: 'var(--font-mono)'
                }}
              >
                <span>{directoryStatusLabel}</span>
                {glassBoxOpen ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
              </span>
            </button>

            {glassBoxOpen && (
              <div
                style={{
                  marginTop: '8px',
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
                  gap: '10px'
                }}
              >
                <pre
                  style={{
                    backgroundColor: '#0f172a',
                    color: '#e2e8f0',
                    padding: '10px',
                    borderRadius: '8px',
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
                    padding: '10px',
                    borderRadius: '8px',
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

          {/* Compact < Previous | Dots | Next > Footer */}
          <div
            style={{
              borderTop: '1px solid var(--border-subtle)',
              paddingTop: '12px',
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
              style={{ height: '34px', padding: '0 14px', fontSize: '12px', opacity: activeStep === 1 ? 0.35 : 1 }}
            >
              ← Previous
            </button>

            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              {[1, 2, 3].map((dot) => (
                <span
                  key={dot}
                  style={{
                    width: activeStep === dot ? '8px' : '6px',
                    height: activeStep === dot ? '8px' : '6px',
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
              style={{ height: '34px', padding: '0 14px', fontSize: '12px', opacity: canGoNext ? 1 : 0.35 }}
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
