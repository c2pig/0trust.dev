import React from 'react';
import type { LabManifest } from '../../contracts/labManifest';

export interface CampusHallSvgProps {
  highlightedLabId: LabManifest['id'] | null;
  consultantName: string | null;
  onSelectLab: (labId: LabManifest['id']) => void;
  onHoverLab: (labId: LabManifest['id'] | null) => void;
  onOpenBadgingDesk: () => void;
}

export const CampusHallSvg: React.FC<CampusHallSvgProps> = ({
  highlightedLabId,
  consultantName,
  onSelectLab,
  onHoverLab,
  onOpenBadgingDesk
}) => {
  const boothProps = (labId: LabManifest['id'], isTeal = false) => ({
    className: `campus-svg-booth${isTeal ? ' is-teal' : ''}${
      highlightedLabId === labId ? ' is-highlighted' : ''
    }`,
    role: 'button' as const,
    tabIndex: 0,
    onClick: () => onSelectLab(labId),
    onMouseEnter: () => onHoverLab(labId),
    onMouseLeave: () => onHoverLab(null),
    onKeyDown: (e: React.KeyboardEvent<SVGGElement>) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onSelectLab(labId);
      }
    }
  });

  const shortSecOps = consultantName ? `${consultantName} · SecOps` : 'Your Role: SecOps';
  const shortAiSec = consultantName ? `${consultantName} · AI Sec` : 'Your Role: AI Sec';
  const shortAppSec = consultantName ? `${consultantName} · AppSec` : 'Your Role: AppSec';
  const shortDpo = consultantName ? `${consultantName} · DPO` : 'Role: DPO · KMS';
  const shortAuditor = consultantName ? `${consultantName} · Auditor` : 'Role: GRC Auditor';
  const shortSocLead = consultantName ? `${consultantName} · SOC Lead` : 'Your Role: SOC Lead';
  const shortNetAdmin = consultantName ? `${consultantName} · Network Sec` : 'Your Role: Network Sec';
  const shortSocTier2 = consultantName ? `${consultantName} · SOC Tier 2` : 'Role: SOC Tier 2';
  const shortCiso = consultantName ? `${consultantName} · CISO` : 'Role: CISO';

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 1600 900"
      className="campus-hall-svg"
      role="img"
      aria-label="Zero Trust Inc. — Interactive Learning Campus"
    >
      <defs>
        {/* Option A: Modern University Atrium (Warm Limestone, Bright Skylight, Cobalt & Forest Teal) */}
        <linearGradient id="campusSkyGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#e0f2fe" />
          <stop offset="55%" stopColor="#f0f9ff" />
          <stop offset="100%" stopColor="#e2e8f0" />
        </linearGradient>

        <linearGradient id="campusAtriumWall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#faf8f5" />
          <stop offset="100%" stopColor="#e7e2d8" />
        </linearGradient>

        <linearGradient id="campusFloorGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#e2e8f0" />
          <stop offset="35%" stopColor="#f1f5f9" />
          <stop offset="100%" stopColor="#cbd5e1" />
        </linearGradient>

        <linearGradient id="campusSlateBanner" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1e293b" />
          <stop offset="100%" stopColor="#0f172a" />
        </linearGradient>

        <linearGradient id="campusAisleCobalt" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#2563eb" stopOpacity="0.06" />
          <stop offset="100%" stopColor="#2563eb" stopOpacity="0.14" />
        </linearGradient>

        <linearGradient id="campusAisleTeal" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0f766e" stopOpacity="0.06" />
          <stop offset="100%" stopColor="#0f766e" stopOpacity="0.14" />
        </linearGradient>

        <filter id="campusShadowLg" x="-15%" y="-15%" width="130%" height="140%">
          <feDropShadow dx="0" dy="10" stdDeviation="10" floodColor="#0f172a" floodOpacity="0.16" />
        </filter>
        <filter id="campusShadowMd" x="-15%" y="-15%" width="130%" height="140%">
          <feDropShadow dx="0" dy="6" stdDeviation="6" floodColor="#0f172a" floodOpacity="0.12" />
        </filter>
      </defs>

      {/* Vaulted Skylight Ceiling */}
      <rect x="0" y="0" width="1600" height="350" fill="url(#campusSkyGrad)" />
      <g stroke="#94a3b8" strokeWidth="1.8" opacity="0.45">
        <line x1="0" y1="0" x2="620" y2="260" />
        <line x1="200" y1="0" x2="670" y2="260" />
        <line x1="420" y1="0" x2="720" y2="260" />
        <line x1="620" y1="0" x2="765" y2="260" />
        <line x1="800" y1="0" x2="800" y2="260" />
        <line x1="980" y1="0" x2="835" y2="260" />
        <line x1="1180" y1="0" x2="880" y2="260" />
        <line x1="1400" y1="0" x2="930" y2="260" />
        <line x1="1600" y1="0" x2="980" y2="260" />
      </g>
      <g fill="none" stroke="#ffffff" strokeWidth="3" opacity="0.9">
        <path d="M 60,40 Q 800,-20 1540,40" />
        <path d="M 180,105 Q 800,45 1420,105" />
        <path d="M 320,170 Q 800,120 1280,170" />
        <path d="M 460,225 Q 800,185 1140,225" />
      </g>

      {/* Warm Limestone Mezzanine Galleries */}
      <polygon points="0,125 540,248 540,350 0,395" fill="url(#campusAtriumWall)" stroke="#cbd5e1" strokeWidth="1.5" />
      <polygon points="1600,125 1060,248 1060,350 1600,395" fill="url(#campusAtriumWall)" stroke="#cbd5e1" strokeWidth="1.5" />
      <polygon points="0,235 540,292 540,316 0,272" fill="#e0f2fe" opacity="0.55" stroke="#94a3b8" strokeWidth="1" />
      <polygon points="1600,235 1060,292 1060,316 1600,272" fill="#e0f2fe" opacity="0.55" stroke="#94a3b8" strokeWidth="1" />

      {/* Back Glass Curtain Wall */}
      <rect x="540" y="248" width="520" height="102" fill="#f0f9ff" opacity="0.85" stroke="#cbd5e1" strokeWidth="1.5" />
      <g stroke="#cbd5e1" strokeWidth="1.2" opacity="0.7">
        <line x1="626" y1="248" x2="626" y2="350" />
        <line x1="713" y1="248" x2="713" y2="350" />
        <line x1="800" y1="248" x2="800" y2="350" />
        <line x1="887" y1="248" x2="887" y2="350" />
        <line x1="974" y1="248" x2="974" y2="350" />
      </g>
      <rect x="665" y="274" width="270" height="32" rx="6" fill="#1e293b" stroke="#d97706" strokeWidth="1.5" />
      <text x="800" y="294" textAnchor="middle" fill="#f8fafc" fontFamily="system-ui, -apple-system, sans-serif" fontSize="11.5" fontWeight="700" letterSpacing="1.2">
        ZERO TRUST ARCHITECTURE LABS
      </text>

      {/* Soft Slate Terrazzo Floor */}
      <polygon points="0,395 540,350 1060,350 1600,395 1600,900 0,900" fill="url(#campusFloorGrad)" />
      <g stroke="#ffffff" strokeWidth="1.2" opacity="0.55">
        <line x1="800" y1="350" x2="800" y2="900" />
        <line x1="650" y1="350" x2="340" y2="900" />
        <line x1="950" y1="350" x2="1260" y2="900" />
        <line x1="540" y1="350" x2="0" y2="760" />
        <line x1="1060" y1="350" x2="1600" y2="760" />
        <line x1="0" y1="455" x2="1600" y2="455" />
        <line x1="0" y1="555" x2="1600" y2="555" />
        <line x1="0" y1="680" x2="1600" y2="680" />
        <line x1="0" y1="815" x2="1600" y2="815" />
      </g>

      {/* Color-Coded Aisle Carpets (Cobalt Blue vs Forest Teal) */}
      <polygon points="20,785 80,362 605,362 668,785" fill="url(#campusAisleCobalt)" stroke="#2563eb" strokeWidth="1.5" strokeOpacity="0.35" />
      <polygon points="942,785 995,362 1520,362 1580,785" fill="url(#campusAisleTeal)" stroke="#0f766e" strokeWidth="1.5" strokeOpacity="0.35" />

      {/* Aisle Signboard Pills */}
      <g fontFamily="system-ui, -apple-system, sans-serif">
        <rect x="92" y="330" width="320" height="28" rx="14" fill="#1e3a8a" stroke="#bfdbfe" strokeWidth="1.5" filter="url(#campusShadowMd)" />
        <text x="252" y="348" textAnchor="middle" fill="#ffffff" fontSize="11.5" fontWeight="800" letterSpacing="0.8">
          AISLE A · SECURITY &amp; GOVERNANCE (5)
        </text>
        <rect x="1188" y="330" width="320" height="28" rx="14" fill="#115e59" stroke="#99f6e4" strokeWidth="1.5" filter="url(#campusShadowMd)" />
        <text x="1348" y="348" textAnchor="middle" fill="#ffffff" fontSize="11.5" fontWeight="800" letterSpacing="0.8">
          AISLE B · SECOPS &amp; CISO WAR ROOM (4)
        </text>
      </g>

      {/* Overhead Curved Slate Navy + Gold Banner */}
      <g filter="url(#campusShadowLg)">
        <line x1="530" y1="0" x2="530" y2="68" stroke="#64748b" strokeWidth="2.5" />
        <line x1="800" y1="0" x2="800" y2="54" stroke="#64748b" strokeWidth="2.5" />
        <line x1="1070" y1="0" x2="1070" y2="68" stroke="#64748b" strokeWidth="2.5" />
        <ellipse cx="800" cy="138" rx="345" ry="44" fill="#0f172a" stroke="#d97706" strokeWidth="2" />
        <path d="M 455,66 C 455,32 1145,32 1145,66 L 1145,138 C 1145,172 455,172 455,138 Z" fill="url(#campusSlateBanner)" stroke="#d97706" strokeWidth="2" />
        <path d="M 460,68 C 460,38 1140,38 1140,68" fill="none" stroke="#fbbf24" strokeWidth="1.5" opacity="0.7" />
        <path d="M 460,136 C 460,166 1140,166 1140,136" fill="none" stroke="#d97706" strokeWidth="2.5" />
        <text x="800" y="76" textAnchor="middle" fill="#fbbf24" fontFamily="ui-monospace, SFMono-Regular, monospace" fontSize="13" fontWeight="700" letterSpacing="2.5">
          INTERACTIVE LEARNING CAMPUS
        </text>
        <text x="800" y="118" textAnchor="middle" fill="#ffffff" fontFamily="system-ui, -apple-system, sans-serif" fontSize="38" fontWeight="900" letterSpacing="2.5">
          ZERO TRUST <tspan fill="#93c5fd">CAMPUS</tspan>
        </text>
        <text x="800" y="143" textAnchor="middle" fill="#e2e8f0" fontFamily="system-ui, -apple-system, sans-serif" fontSize="12.5" fontWeight="600" letterSpacing="1">
          GUIDED ATTACK &amp; DEFENSE SIMULATIONS
        </text>
      </g>

      {/* LEFT AISLE — 5 ACADEMIC COBALT BLUE BOOTHS */}
      <g id="booth-data-byok" transform="translate(88, 376)" filter="url(#campusShadowMd)" {...boothProps('data-byok')}>
        <polygon points="-8,154 228,154 240,168 -20,168" fill="#2563eb" opacity="0.18" />
        <rect x="6" y="34" width="208" height="118" fill="#ffffff" stroke="#bfdbfe" strokeWidth="1.5" />
        <polygon points="-4,10 224,10 218,38 2,38" fill="#2563eb" stroke="#1d4ed8" strokeWidth="1.5" />
        <text x="110" y="29" textAnchor="middle" fill="#ffffff" fontFamily="ui-monospace, monospace" fontSize="12" fontWeight="800">LAB 7 · DATA &amp; BYOK</text>
        <rect x="20" y="48" width="180" height="58" rx="6" fill="#eff6ff" stroke="#bfdbfe" strokeWidth="1.2" />
        <text x="110" y="71" textAnchor="middle" fill="#0f172a" fontFamily="system-ui, sans-serif" fontSize="12" fontWeight="700">BYOK Crypto-Shredding</text>
        <text x="110" y="90" textAnchor="middle" fill="#1d4ed8" fontFamily="ui-monospace, monospace" fontSize="11" fontWeight="600">{shortDpo}</text>
        <rect x="44" y="118" width="132" height="32" rx="6" fill="#1e3a8a" />
        <text x="110" y="138" textAnchor="middle" fill="#ffffff" fontFamily="system-ui, sans-serif" fontSize="11" fontWeight="700">Inspect Lab →</text>
      </g>

      <g id="booth-grc-compliance" transform="translate(342, 376)" filter="url(#campusShadowMd)" {...boothProps('grc-compliance')}>
        <polygon points="-8,154 228,154 240,168 -20,168" fill="#2563eb" opacity="0.18" />
        <rect x="6" y="34" width="208" height="118" fill="#ffffff" stroke="#bfdbfe" strokeWidth="1.5" />
        <polygon points="-4,10 224,10 218,38 2,38" fill="#2563eb" stroke="#1d4ed8" strokeWidth="1.5" />
        <text x="110" y="29" textAnchor="middle" fill="#ffffff" fontFamily="ui-monospace, monospace" fontSize="12" fontWeight="800">LAB 8 · GRC COMPLIANCE</text>
        <rect x="20" y="48" width="180" height="58" rx="6" fill="#eff6ff" stroke="#bfdbfe" strokeWidth="1.2" />
        <text x="110" y="71" textAnchor="middle" fill="#0f172a" fontFamily="system-ui, sans-serif" fontSize="12" fontWeight="700">RMiT / ISO 27001 Drift</text>
        <text x="110" y="90" textAnchor="middle" fill="#1d4ed8" fontFamily="ui-monospace, monospace" fontSize="11" fontWeight="600">{shortAuditor}</text>
        <rect x="44" y="118" width="132" height="32" rx="6" fill="#1e3a8a" />
        <text x="110" y="138" textAnchor="middle" fill="#ffffff" fontFamily="system-ui, sans-serif" fontSize="11" fontWeight="700">Inspect Lab →</text>
      </g>

      <g id="booth-workforce-journey" transform="translate(36, 576)" filter="url(#campusShadowLg)" {...boothProps('workforce-journey')}>
        <polygon points="-8,176 202,176 216,194 -22,194" fill="#2563eb" opacity="0.22" />
        <rect x="6" y="38" width="182" height="138" fill="#ffffff" stroke="#bfdbfe" strokeWidth="1.8" />
        <polygon points="-6,8 200,8 194,40 0,40" fill="#2563eb" stroke="#1d4ed8" strokeWidth="1.8" />
        <text x="97" y="29" textAnchor="middle" fill="#ffffff" fontFamily="ui-monospace, monospace" fontSize="12" fontWeight="800">LAB 1 · WORKFORCE ID</text>
        <rect x="18" y="52" width="158" height="68" rx="6" fill="#eff6ff" stroke="#bfdbfe" strokeWidth="1.3" />
        <text x="97" y="76" textAnchor="middle" fill="#0f172a" fontFamily="system-ui, sans-serif" fontSize="13" fontWeight="800">SCIM · JIT · CAEP</text>
        <text x="97" y="95" textAnchor="middle" fill="#1d4ed8" fontFamily="ui-monospace, monospace" fontSize="11" fontWeight="700">{shortSecOps}</text>
        <text x="97" y="110" textAnchor="middle" fill="#475569" fontFamily="system-ui, sans-serif" fontSize="10">Trigger: Maya Lin</text>
        <rect x="34" y="134" width="126" height="36" rx="6" fill="#1e3a8a" />
        <text x="97" y="157" textAnchor="middle" fill="#ffffff" fontFamily="system-ui, sans-serif" fontSize="12" fontWeight="800">Step Inside →</text>
      </g>

      <g id="booth-agentic-transaction" transform="translate(248, 576)" filter="url(#campusShadowLg)" {...boothProps('agentic-transaction')}>
        <polygon points="-8,176 202,176 216,194 -22,194" fill="#2563eb" opacity="0.22" />
        <rect x="6" y="38" width="182" height="138" fill="#ffffff" stroke="#bfdbfe" strokeWidth="1.8" />
        <polygon points="-6,8 200,8 194,40 0,40" fill="#2563eb" stroke="#1d4ed8" strokeWidth="1.8" />
        <text x="97" y="29" textAnchor="middle" fill="#ffffff" fontFamily="ui-monospace, monospace" fontSize="12" fontWeight="800">LAB 2 · AGENTIC AI</text>
        <rect x="18" y="52" width="158" height="68" rx="6" fill="#eff6ff" stroke="#bfdbfe" strokeWidth="1.3" />
        <text x="97" y="76" textAnchor="middle" fill="#0f172a" fontFamily="system-ui, sans-serif" fontSize="13" fontWeight="800">AI Financial Actions</text>
        <text x="97" y="95" textAnchor="middle" fill="#1d4ed8" fontFamily="ui-monospace, monospace" fontSize="11" fontWeight="700">{shortAiSec}</text>
        <text x="97" y="110" textAnchor="middle" fill="#475569" fontFamily="system-ui, sans-serif" fontSize="10">Trigger: Sarah Chen</text>
        <rect x="34" y="134" width="126" height="36" rx="6" fill="#1e3a8a" />
        <text x="97" y="157" textAnchor="middle" fill="#ffffff" fontFamily="system-ui, sans-serif" fontSize="12" fontWeight="800">Step Inside →</text>
      </g>

      <g id="booth-devsecops-gatekeeper" transform="translate(460, 576)" filter="url(#campusShadowLg)" {...boothProps('devsecops-gatekeeper')}>
        <polygon points="-8,176 202,176 216,194 -22,194" fill="#2563eb" opacity="0.22" />
        <rect x="6" y="38" width="182" height="138" fill="#ffffff" stroke="#bfdbfe" strokeWidth="1.8" />
        <polygon points="-6,8 200,8 194,40 0,40" fill="#2563eb" stroke="#1d4ed8" strokeWidth="1.8" />
        <text x="97" y="29" textAnchor="middle" fill="#ffffff" fontFamily="ui-monospace, monospace" fontSize="12" fontWeight="800">LAB 4 · DEVSECOPS</text>
        <rect x="18" y="52" width="158" height="68" rx="6" fill="#eff6ff" stroke="#bfdbfe" strokeWidth="1.3" />
        <text x="97" y="76" textAnchor="middle" fill="#0f172a" fontFamily="system-ui, sans-serif" fontSize="13" fontWeight="800">OPA · SBOM · Cosign</text>
        <text x="97" y="95" textAnchor="middle" fill="#1d4ed8" fontFamily="ui-monospace, monospace" fontSize="11" fontWeight="700">{shortAppSec}</text>
        <text x="97" y="110" textAnchor="middle" fill="#475569" fontFamily="system-ui, sans-serif" fontSize="10">Trigger: Jordan Lee</text>
        <rect x="34" y="134" width="126" height="36" rx="6" fill="#1e3a8a" />
        <text x="97" y="157" textAnchor="middle" fill="#ffffff" fontFamily="system-ui, sans-serif" fontSize="12" fontWeight="800">Step Inside →</text>
      </g>

      {/* RIGHT AISLE — 4 DEEP FOREST TEAL BOOTHS */}
      <g id="booth-secops-soar" transform="translate(1032, 376)" filter="url(#campusShadowMd)" {...boothProps('secops-soar', true)}>
        <polygon points="-8,154 228,154 240,168 -20,168" fill="#0f766e" opacity="0.18" />
        <rect x="6" y="34" width="208" height="118" fill="#ffffff" stroke="#99f6e4" strokeWidth="1.5" />
        <polygon points="-4,10 224,10 218,38 2,38" fill="#0f766e" stroke="#115e59" strokeWidth="1.5" />
        <text x="110" y="29" textAnchor="middle" fill="#ffffff" fontFamily="ui-monospace, monospace" fontSize="12" fontWeight="800">LAB 6 · SECOPS &amp; SOAR</text>
        <rect x="20" y="48" width="180" height="58" rx="6" fill="#f0fdfa" stroke="#99f6e4" strokeWidth="1.2" />
        <text x="110" y="71" textAnchor="middle" fill="#0f172a" fontFamily="system-ui, sans-serif" fontSize="12" fontWeight="700">Sigma SIEM &amp; SOAR</text>
        <text x="110" y="90" textAnchor="middle" fill="#0f766e" fontFamily="ui-monospace, monospace" fontSize="11" fontWeight="600">{shortSocTier2}</text>
        <rect x="44" y="118" width="132" height="32" rx="6" fill="#115e59" />
        <text x="110" y="138" textAnchor="middle" fill="#ffffff" fontFamily="system-ui, sans-serif" fontSize="11" fontWeight="700">Inspect Lab →</text>
      </g>

      <g id="booth-resilience-tabletop" transform="translate(1288, 376)" filter="url(#campusShadowMd)" {...boothProps('resilience-tabletop', true)}>
        <polygon points="-8,154 228,154 240,168 -20,168" fill="#0f766e" opacity="0.18" />
        <rect x="6" y="34" width="208" height="118" fill="#ffffff" stroke="#99f6e4" strokeWidth="1.5" />
        <polygon points="-4,10 224,10 218,38 2,38" fill="#0f766e" stroke="#115e59" strokeWidth="1.5" />
        <text x="110" y="29" textAnchor="middle" fill="#ffffff" fontFamily="ui-monospace, monospace" fontSize="12" fontWeight="800">LAB 9 · RESILIENCE</text>
        <rect x="20" y="48" width="180" height="58" rx="6" fill="#f0fdfa" stroke="#99f6e4" strokeWidth="1.2" />
        <text x="110" y="71" textAnchor="middle" fill="#0f172a" fontFamily="system-ui, sans-serif" fontSize="12" fontWeight="700">R2 Lock &amp; 2-of-2 Vault</text>
        <text x="110" y="90" textAnchor="middle" fill="#0f766e" fontFamily="ui-monospace, monospace" fontSize="11" fontWeight="600">{shortCiso}</text>
        <rect x="44" y="118" width="132" height="32" rx="6" fill="#115e59" />
        <text x="110" y="138" textAnchor="middle" fill="#ffffff" fontFamily="system-ui, sans-serif" fontSize="11" fontWeight="700">Inspect Lab →</text>
      </g>

      <g id="booth-secops-resilience" transform="translate(972, 576)" filter="url(#campusShadowLg)" {...boothProps('secops-resilience', true)}>
        <polygon points="-10,176 280,176 296,194 -26,194" fill="#0f766e" opacity="0.22" />
        <rect x="8" y="38" width="254" height="138" fill="#ffffff" stroke="#99f6e4" strokeWidth="1.8" />
        <polygon points="-6,8 276,8 270,40 0,40" fill="#0f766e" stroke="#115e59" strokeWidth="1.8" />
        <text x="135" y="29" textAnchor="middle" fill="#ffffff" fontFamily="ui-monospace, monospace" fontSize="12.5" fontWeight="800">LAB 3 · AI KILL SWITCH</text>
        <rect x="22" y="52" width="226" height="68" rx="6" fill="#f0fdfa" stroke="#99f6e4" strokeWidth="1.3" />
        <text x="135" y="76" textAnchor="middle" fill="#0f172a" fontFamily="system-ui, sans-serif" fontSize="13.5" fontWeight="800">AI-BOM &amp; 3-Tier Kill Switch</text>
        <text x="135" y="95" textAnchor="middle" fill="#0f766e" fontFamily="ui-monospace, monospace" fontSize="11.5" fontWeight="700">{shortSocLead}</text>
        <text x="135" y="110" textAnchor="middle" fill="#475569" fontFamily="system-ui, sans-serif" fontSize="10">Trigger: Kieran Patel · MLSecOps</text>
        <rect x="64" y="134" width="142" height="36" rx="6" fill="#115e59" />
        <text x="135" y="157" textAnchor="middle" fill="#ffffff" fontFamily="system-ui, sans-serif" fontSize="12" fontWeight="800">Step Inside →</text>
      </g>

      <g id="booth-sase-tunnel" transform="translate(1286, 576)" filter="url(#campusShadowLg)" {...boothProps('sase-tunnel', true)}>
        <polygon points="-10,176 280,176 296,194 -26,194" fill="#0f766e" opacity="0.22" />
        <rect x="8" y="38" width="254" height="138" fill="#ffffff" stroke="#99f6e4" strokeWidth="1.8" />
        <polygon points="-6,8 276,8 270,40 0,40" fill="#0f766e" stroke="#115e59" strokeWidth="1.8" />
        <text x="135" y="29" textAnchor="middle" fill="#ffffff" fontFamily="ui-monospace, monospace" fontSize="12.5" fontWeight="800">LAB 5 · SASE &amp; TUNNEL</text>
        <rect x="22" y="52" width="226" height="68" rx="6" fill="#f0fdfa" stroke="#99f6e4" strokeWidth="1.3" />
        <text x="135" y="76" textAnchor="middle" fill="#0f172a" fontFamily="system-ui, sans-serif" fontSize="13.5" fontWeight="800">WARP · Tunnel · Gateway DNS</text>
        <text x="135" y="95" textAnchor="middle" fill="#0f766e" fontFamily="ui-monospace, monospace" fontSize="11.5" fontWeight="700">{shortNetAdmin}</text>
        <text x="135" y="110" textAnchor="middle" fill="#475569" fontFamily="system-ui, sans-serif" fontSize="10">Trigger: Samira Al-Mansoor</text>
        <rect x="64" y="134" width="142" height="36" rx="6" fill="#115e59" />
        <text x="135" y="157" textAnchor="middle" fill="#ffffff" fontFamily="system-ui, sans-serif" fontSize="12" fontWeight="800">Step Inside →</text>
      </g>

      {/* CENTER ISLAND: IDENTITY & BADGING DESK (Slate Navy + Warm Gold/Brass, NO 4-person silhouettes) */}
      <g
        id="desk-identity-badging"
        className="campus-svg-booth"
        role="button"
        tabIndex={0}
        onClick={onOpenBadgingDesk}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onOpenBadgingDesk();
          }
        }}
        filter="url(#campusShadowLg)"
      >
        <ellipse cx="800" cy="806" rx="168" ry="38" fill="#d97706" opacity="0.14" />
        <ellipse cx="800" cy="804" rx="148" ry="30" fill="#1e293b" stroke="#d97706" strokeWidth="2" />
        <line x1="712" y1="538" x2="712" y2="660" stroke="#94a3b8" strokeWidth="3" />
        <line x1="888" y1="538" x2="888" y2="660" stroke="#94a3b8" strokeWidth="3" />
        <path d="M 678,510 C 678,490 922,490 922,510 L 922,544 C 922,564 678,564 678,544 Z" fill="url(#campusSlateBanner)" stroke="#d97706" strokeWidth="2" />
        <text x="800" y="534" textAnchor="middle" fill="#ffffff" fontFamily="system-ui, -apple-system, sans-serif" fontSize="15" fontWeight="900" letterSpacing="1.2">
          IDENTITY &amp; BADGING DESK
        </text>
        <rect x="738" y="592" width="124" height="58" rx="6" fill="#0f172a" stroke="#d97706" strokeWidth="1.5" />
        <text x="800" y="615" textAnchor="middle" fill="#fbbf24" fontFamily="ui-monospace, monospace" fontSize="10.5" fontWeight="800">SECURITY PASS</text>
        <text x="800" y="634" textAnchor="middle" fill="#e2e8f0" fontFamily="system-ui, sans-serif" fontSize="10">Entra OTP → Okta JIT</text>
        <path d="M 670,708 C 670,736 930,736 930,708 L 930,784 C 930,814 670,814 670,784 Z" fill="url(#campusSlateBanner)" stroke="#d97706" strokeWidth="2" />
        <path d="M 664,706 C 664,734 936,734 936,706 C 936,690 664,690 664,706 Z" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.5" />
        <path d="M 675,782 C 675,808 925,808 925,782" fill="none" stroke="#d97706" strokeWidth="2.5" />
        <text x="800" y="756" textAnchor="middle" fill="#ffffff" fontFamily="system-ui, sans-serif" fontSize="12" fontWeight="800" letterSpacing="0.5">
          {consultantName ? `CLEARED: ${consultantName.toUpperCase()}` : 'REGISTER YOUR SECURITY PASS'}
        </text>
        <text x="800" y="775" textAnchor="middle" fill="#fbbf24" fontFamily="ui-monospace, monospace" fontSize="10.5" fontWeight="600">
          {consultantName ? '12H PASS ACTIVE · CLICK TO MANAGE' : 'CLICK TO GET 12H LAB ACCESS'}
        </text>
      </g>

      {/* Footer Legend */}
      <rect x="0" y="866" width="1600" height="34" fill="#1e293b" />
      <text x="36" y="888" fill="#fbbf24" fontFamily="ui-monospace, monospace" fontSize="12" fontWeight="700">
        ZERO TRUST INC. · 0TRUST.DEV/CAMPUS
      </text>
      <text x="800" y="888" textAnchor="middle" fill="#e2e8f0" fontFamily="system-ui, sans-serif" fontSize="12">
        Click any lab station to inspect its Mission Brief &amp; seats · Trigger seats stay unlocked for simulation
      </text>
      <text x="1564" y="888" textAnchor="end" fill="#93c5fd" fontFamily="ui-monospace, monospace" fontSize="12" fontWeight="700">
        9 INTERACTIVE LABS
      </text>
    </svg>
  );
};
