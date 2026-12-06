import React from 'react';
import { LIVE_LAB_MANIFESTS, isLabPublic, type LabManifest } from '../../contracts/labManifest';

const TRACK_A_IDS: LabManifest['id'][] = [
  'workforce-journey',
  'agentic-transaction',
  'devsecops-gatekeeper',
  'data-byok',
  'grc-compliance'
];

const TRACK_B_IDS: LabManifest['id'][] = [
  'secops-resilience',
  'sase-tunnel',
  'secops-soar',
  'resilience-tabletop'
];

export interface LabTopologyMapProps {
  highlightedLabId: LabManifest['id'] | null;
  operatorName: string | null;
  onSelectLab: (labId: LabManifest['id']) => void;
  onHoverLab: (labId: LabManifest['id'] | null) => void;
  onOpenAccessRegistration: () => void;
}

export const LabTopologyMap: React.FC<LabTopologyMapProps> = ({
  highlightedLabId,
  operatorName,
  onSelectLab,
  onHoverLab,
  onOpenAccessRegistration
}) => {
  const showNode = (labId: LabManifest['id']) => isLabPublic(LIVE_LAB_MANIFESTS[labId]);
  const trackACount = TRACK_A_IDS.filter(showNode).length;
  const trackBCount = TRACK_B_IDS.filter(showNode).length;
  const totalCount = trackACount + trackBCount;

  const nodeProps = (labId: LabManifest['id'], isTeal = false) => ({
    className: `workbench-svg-node${isTeal ? ' is-teal' : ''}${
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

  const shortSecOps = operatorName ? `${operatorName} · SecOps` : 'Defender: SecOps';
  const shortAiSec = operatorName ? `${operatorName} · AI Sec` : 'Defender: AI Sec';
  const shortAppSec = operatorName ? `${operatorName} · AppSec` : 'Defender: AppSec';
  const shortDpo = operatorName ? `${operatorName} · DPO` : 'Defender: DPO · KMS';
  const shortAuditor = operatorName ? `${operatorName} · Auditor` : 'Defender: GRC Auditor';
  const shortSocLead = operatorName ? `${operatorName} · SOC Lead` : 'Defender: SOC Lead';
  const shortNetAdmin = operatorName ? `${operatorName} · Network Sec` : 'Defender: Network Sec';
  const shortSocTier2 = operatorName ? `${operatorName} · SOC Tier 2` : 'Defender: SOC Tier 2';
  const shortCiso = operatorName ? `${operatorName} · CISO` : 'Defender: CISO';

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 1600 900"
      className="workbench-topology-svg"
      role="img"
      aria-label="Security Operations Lab — Interactive Topology Map"
    >
      <defs>
        {/* Gentle Warm-Paper Palette (aligned with 0trust.dev) */}
        <linearGradient id="workbenchSkyGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#f5f3ee" />
          <stop offset="55%" stopColor="#faf9f6" />
          <stop offset="100%" stopColor="#efede8" />
        </linearGradient>

        <linearGradient id="workbenchWallGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#faf9f6" />
          <stop offset="100%" stopColor="#ece9e2" />
        </linearGradient>

        <linearGradient id="workbenchFloorGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#efede8" />
          <stop offset="40%" stopColor="#f8f7f4" />
          <stop offset="100%" stopColor="#e7e4dc" />
        </linearGradient>

        <linearGradient id="workbenchBannerGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#f3f1ec" />
        </linearGradient>

        <linearGradient id="workbenchTrackACarpet" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#475e7a" stopOpacity="0.03" />
          <stop offset="100%" stopColor="#475e7a" stopOpacity="0.07" />
        </linearGradient>

        <linearGradient id="workbenchTrackBCarpet" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#4a6b65" stopOpacity="0.03" />
          <stop offset="100%" stopColor="#4a6b65" stopOpacity="0.07" />
        </linearGradient>

        <filter id="workbenchShadowLg" x="-15%" y="-15%" width="130%" height="140%">
          <feDropShadow dx="0" dy="8" stdDeviation="8" floodColor="#1c1917" floodOpacity="0.09" />
        </filter>
        <filter id="workbenchShadowMd" x="-15%" y="-15%" width="130%" height="140%">
          <feDropShadow dx="0" dy="5" stdDeviation="5" floodColor="#1c1917" floodOpacity="0.07" />
        </filter>
      </defs>

      {/* Vaulted Skylight Ceiling */}
      <rect x="0" y="0" width="1600" height="350" fill="url(#workbenchSkyGrad)" />
      <g stroke="#d6d3cb" strokeWidth="1.5" opacity="0.65">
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
      <g fill="none" stroke="#ffffff" strokeWidth="2.5" opacity="0.85">
        <path d="M 60,40 Q 800,-20 1540,40" />
        <path d="M 180,105 Q 800,45 1420,105" />
        <path d="M 320,170 Q 800,120 1280,170" />
        <path d="M 460,225 Q 800,185 1140,225" />
      </g>

      {/* Warm Limestone Side Galleries */}
      <polygon points="0,125 540,248 540,350 0,395" fill="url(#workbenchWallGrad)" stroke="#dcd8cf" strokeWidth="1.4" />
      <polygon points="1600,125 1060,248 1060,350 1600,395" fill="url(#workbenchWallGrad)" stroke="#dcd8cf" strokeWidth="1.4" />
      <polygon points="0,235 540,292 540,316 0,272" fill="#f3f1ec" opacity="0.7" stroke="#d6d3cb" strokeWidth="1" />
      <polygon points="1600,235 1060,292 1060,316 1600,272" fill="#f3f1ec" opacity="0.7" stroke="#d6d3cb" strokeWidth="1" />

      {/* Back Glass Curtain Wall */}
      <rect x="540" y="248" width="520" height="102" fill="#faf9f6" opacity="0.9" stroke="#dcd8cf" strokeWidth="1.4" />
      <g stroke="#e2dfd7" strokeWidth="1.2" opacity="0.85">
        <line x1="626" y1="248" x2="626" y2="350" />
        <line x1="713" y1="248" x2="713" y2="350" />
        <line x1="800" y1="248" x2="800" y2="350" />
        <line x1="887" y1="248" x2="887" y2="350" />
        <line x1="974" y1="248" x2="974" y2="350" />
      </g>
      <rect x="665" y="274" width="270" height="32" rx="6" fill="#ffffff" stroke="#d6d3cb" strokeWidth="1.2" />
      <text x="800" y="294" textAnchor="middle" fill="#57534e" fontFamily="var(--font-mono)" fontSize="11" fontWeight="600" letterSpacing="0.8">
        ZERO TRUST LAB TOPOLOGY
      </text>

      {/* Soft Warm Stone Floor */}
      <polygon points="0,395 540,350 1060,350 1600,395 1600,900 0,900" fill="url(#workbenchFloorGrad)" />
      <g stroke="#ffffff" strokeWidth="1.2" opacity="0.65">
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

      {/* Track Zone Carpets */}
      <polygon points="20,785 80,362 605,362 668,785" fill="url(#workbenchTrackACarpet)" stroke="#94a3b8" strokeWidth="1.2" strokeOpacity="0.35" />
      <polygon points="942,785 995,362 1520,362 1580,785" fill="url(#workbenchTrackBCarpet)" stroke="#86a59e" strokeWidth="1.2" strokeOpacity="0.35" />

      {/* Track Signboard Pills */}
      <g fontFamily="var(--font-sans)">
        <rect x="92" y="330" width="320" height="28" rx="14" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.3" filter="url(#workbenchShadowMd)" />
        <text x="252" y="348" textAnchor="middle" fill="#3b506b" fontSize="11" fontWeight="700" letterSpacing="0.6">
          TRACK A · SECURITY &amp; GOVERNANCE ({trackACount})
        </text>
        <rect x="1188" y="330" width="320" height="28" rx="14" fill="#ffffff" stroke="#c5d8d3" strokeWidth="1.3" filter="url(#workbenchShadowMd)" />
        <text x="1348" y="348" textAnchor="middle" fill="#3b5752" fontSize="11" fontWeight="700" letterSpacing="0.6">
          TRACK B · SECOPS &amp; CISO WAR ROOM ({trackBCount})
        </text>
      </g>

      {/* Overhead Curved Soft Warm-Paper Header Banner */}
      <g filter="url(#workbenchShadowLg)">
        <line x1="530" y1="0" x2="530" y2="68" stroke="#c7c3ba" strokeWidth="2" />
        <line x1="800" y1="0" x2="800" y2="54" stroke="#c7c3ba" strokeWidth="2" />
        <line x1="1070" y1="0" x2="1070" y2="68" stroke="#c7c3ba" strokeWidth="2" />
        <ellipse cx="800" cy="138" rx="345" ry="44" fill="#e7e4dc" stroke="#d6d3cb" strokeWidth="1.5" />
        <path d="M 455,66 C 455,32 1145,32 1145,66 L 1145,138 C 1145,172 455,172 455,138 Z" fill="url(#workbenchBannerGrad)" stroke="#d6d3cb" strokeWidth="1.5" />
        <path d="M 460,68 C 460,38 1140,38 1140,68" fill="none" stroke="#ffffff" strokeWidth="1.4" opacity="0.9" />
        <path d="M 460,136 C 460,166 1140,166 1140,136" fill="none" stroke="#e2dfd7" strokeWidth="1.2" opacity="0.8" />
        <text x="800" y="76" textAnchor="middle" fill="#78716c" fontFamily="var(--font-mono)" fontSize="12" fontWeight="600" letterSpacing="1.8">
          {totalCount} LIVE {totalCount === 1 ? 'LAB' : 'LABS'}
        </text>
        <text x="800" y="117" textAnchor="middle" fill="#1c1917" fontFamily="var(--font-sans)" fontSize="34" fontWeight="700" letterSpacing="-0.02em">
          SIMULATION <tspan fill="#475e7a">TOPOLOGY</tspan>
        </text>
        <text x="800" y="143" textAnchor="middle" fill="#57534e" fontFamily="var(--font-sans)" fontSize="12" fontWeight="500" letterSpacing="0.8">
          ATTACKER &amp; DEFENDER CONSOLES
        </text>
      </g>

      {/* TRACK A — SECURITY & GOVERNANCE LABS */}
      {showNode('data-byok') && (
      <g id="lab-node-data-byok" transform="translate(88, 376)" filter="url(#workbenchShadowMd)" {...nodeProps('data-byok')}>
        <polygon points="-8,154 228,154 240,168 -20,168" fill="#475e7a" opacity="0.1" />
        <rect x="6" y="34" width="208" height="118" fill="#ffffff" stroke="#d5dfe9" strokeWidth="1.4" />
        <polygon points="-4,10 224,10 218,38 2,38" fill="#475e7a" stroke="#3b506b" strokeWidth="1.4" />
        <text x="110" y="29" textAnchor="middle" fill="#faf9f6" fontFamily="var(--font-mono)" fontSize="11.5" fontWeight="700">{LIVE_LAB_MANIFESTS['data-byok'].id}</text>
        <rect x="20" y="48" width="180" height="58" rx="6" fill="#f5f7fa" stroke="#dde5ee" strokeWidth="1.1" />
        <text x="110" y="71" textAnchor="middle" fill="#1c1917" fontFamily="var(--font-sans)" fontSize="11.5" fontWeight="700">{LIVE_LAB_MANIFESTS['data-byok'].domainLabel}</text>
        <text x="110" y="90" textAnchor="middle" fill="#475e7a" fontFamily="var(--font-mono)" fontSize="10.8" fontWeight="600">{shortDpo}</text>
        <rect x="44" y="118" width="132" height="32" rx="6" fill="#f5f4f0" stroke="#d6d3cb" strokeWidth="1.1" />
        <text x="110" y="138" textAnchor="middle" fill="#1c1917" fontFamily="var(--font-sans)" fontSize="11" fontWeight="600">Inspect Lab →</text>
      </g>
      )}

      {showNode('grc-compliance') && (
      <g id="lab-node-grc-compliance" transform="translate(342, 376)" filter="url(#workbenchShadowMd)" {...nodeProps('grc-compliance')}>
        <polygon points="-8,154 228,154 240,168 -20,168" fill="#475e7a" opacity="0.1" />
        <rect x="6" y="34" width="208" height="118" fill="#ffffff" stroke="#d5dfe9" strokeWidth="1.4" />
        <polygon points="-4,10 224,10 218,38 2,38" fill="#475e7a" stroke="#3b506b" strokeWidth="1.4" />
        <text x="110" y="29" textAnchor="middle" fill="#faf9f6" fontFamily="var(--font-mono)" fontSize="11.5" fontWeight="700">{LIVE_LAB_MANIFESTS['grc-compliance'].id}</text>
        <rect x="20" y="48" width="180" height="58" rx="6" fill="#f5f7fa" stroke="#dde5ee" strokeWidth="1.1" />
        <text x="110" y="71" textAnchor="middle" fill="#1c1917" fontFamily="var(--font-sans)" fontSize="11" fontWeight="700">{LIVE_LAB_MANIFESTS['grc-compliance'].domainLabel}</text>
        <text x="110" y="90" textAnchor="middle" fill="#475e7a" fontFamily="var(--font-mono)" fontSize="10.8" fontWeight="600">{shortAuditor}</text>
        <rect x="44" y="118" width="132" height="32" rx="6" fill="#f5f4f0" stroke="#d6d3cb" strokeWidth="1.1" />
        <text x="110" y="138" textAnchor="middle" fill="#1c1917" fontFamily="var(--font-sans)" fontSize="11" fontWeight="600">Inspect Lab →</text>
      </g>
      )}

      {showNode('workforce-journey') && (
      <g id="lab-node-workforce-journey" transform="translate(36, 576)" filter="url(#workbenchShadowLg)" {...nodeProps('workforce-journey')}>
        <polygon points="-8,176 202,176 216,194 -22,194" fill="#475e7a" opacity="0.12" />
        <rect x="6" y="38" width="182" height="138" fill="#ffffff" stroke="#d5dfe9" strokeWidth="1.5" />
        <polygon points="-6,8 200,8 194,40 0,40" fill="#475e7a" stroke="#3b506b" strokeWidth="1.5" />
        <text x="97" y="29" textAnchor="middle" fill="#faf9f6" fontFamily="var(--font-mono)" fontSize="11" fontWeight="700">{LIVE_LAB_MANIFESTS['workforce-journey'].id}</text>
        <rect x="18" y="52" width="158" height="68" rx="6" fill="#f5f7fa" stroke="#dde5ee" strokeWidth="1.2" />
        <text x="97" y="76" textAnchor="middle" fill="#1c1917" fontFamily="var(--font-sans)" fontSize="12" fontWeight="700">{LIVE_LAB_MANIFESTS['workforce-journey'].domainLabel}</text>
        <text x="97" y="95" textAnchor="middle" fill="#475e7a" fontFamily="var(--font-mono)" fontSize="10.8" fontWeight="600">{shortSecOps}</text>
        <text x="97" y="110" textAnchor="middle" fill="#78716c" fontFamily="var(--font-sans)" fontSize="10">Trigger: Maya Lin</text>
        <rect x="34" y="134" width="126" height="34" rx="6" fill="#f5f4f0" stroke="#d6d3cb" strokeWidth="1.2" />
        <text x="97" y="155" textAnchor="middle" fill="#1c1917" fontFamily="var(--font-sans)" fontSize="11.5" fontWeight="600">Inspect Lab →</text>
      </g>
      )}

      {showNode('agentic-transaction') && (
      <g id="lab-node-agentic-transaction" transform="translate(248, 576)" filter="url(#workbenchShadowLg)" {...nodeProps('agentic-transaction')}>
        <polygon points="-8,176 202,176 216,194 -22,194" fill="#475e7a" opacity="0.12" />
        <rect x="6" y="38" width="182" height="138" fill="#ffffff" stroke="#d5dfe9" strokeWidth="1.5" />
        <polygon points="-6,8 200,8 194,40 0,40" fill="#475e7a" stroke="#3b506b" strokeWidth="1.5" />
        <text x="97" y="29" textAnchor="middle" fill="#faf9f6" fontFamily="var(--font-mono)" fontSize="11" fontWeight="700">{LIVE_LAB_MANIFESTS['agentic-transaction'].id}</text>
        <rect x="18" y="52" width="158" height="68" rx="6" fill="#f5f7fa" stroke="#dde5ee" strokeWidth="1.2" />
        <text x="97" y="76" textAnchor="middle" fill="#1c1917" fontFamily="var(--font-sans)" fontSize="12" fontWeight="700">{LIVE_LAB_MANIFESTS['agentic-transaction'].domainLabel}</text>
        <text x="97" y="95" textAnchor="middle" fill="#475e7a" fontFamily="var(--font-mono)" fontSize="10.8" fontWeight="600">{shortAiSec}</text>
        <text x="97" y="110" textAnchor="middle" fill="#78716c" fontFamily="var(--font-sans)" fontSize="10">Trigger: Sarah Chen</text>
        <rect x="34" y="134" width="126" height="34" rx="6" fill="#f5f4f0" stroke="#d6d3cb" strokeWidth="1.2" />
        <text x="97" y="155" textAnchor="middle" fill="#1c1917" fontFamily="var(--font-sans)" fontSize="11.5" fontWeight="600">Inspect Lab →</text>
      </g>
      )}

      {showNode('devsecops-gatekeeper') && (
      <g id="lab-node-devsecops-gatekeeper" transform="translate(460, 576)" filter="url(#workbenchShadowLg)" {...nodeProps('devsecops-gatekeeper')}>
        <polygon points="-8,176 202,176 216,194 -22,194" fill="#475e7a" opacity="0.12" />
        <rect x="6" y="38" width="182" height="138" fill="#ffffff" stroke="#d5dfe9" strokeWidth="1.5" />
        <polygon points="-6,8 200,8 194,40 0,40" fill="#475e7a" stroke="#3b506b" strokeWidth="1.5" />
        <text x="97" y="29" textAnchor="middle" fill="#faf9f6" fontFamily="var(--font-mono)" fontSize="10.5" fontWeight="700">{LIVE_LAB_MANIFESTS['devsecops-gatekeeper'].id}</text>
        <rect x="18" y="52" width="158" height="68" rx="6" fill="#f5f7fa" stroke="#dde5ee" strokeWidth="1.2" />
        <text x="97" y="76" textAnchor="middle" fill="#1c1917" fontFamily="var(--font-sans)" fontSize="10.8" fontWeight="700">{LIVE_LAB_MANIFESTS['devsecops-gatekeeper'].domainLabel}</text>
        <text x="97" y="95" textAnchor="middle" fill="#475e7a" fontFamily="var(--font-mono)" fontSize="10.8" fontWeight="600">{shortAppSec}</text>
        <text x="97" y="110" textAnchor="middle" fill="#78716c" fontFamily="var(--font-sans)" fontSize="10">Trigger: Jordan Lee</text>
        <rect x="34" y="134" width="126" height="34" rx="6" fill="#f5f4f0" stroke="#d6d3cb" strokeWidth="1.2" />
        <text x="97" y="155" textAnchor="middle" fill="#1c1917" fontFamily="var(--font-sans)" fontSize="11.5" fontWeight="600">Inspect Lab →</text>
      </g>
      )}

      {/* TRACK B — SECOPS & CISO WAR ROOM LABS */}
      {showNode('secops-soar') && (
      <g id="lab-node-secops-soar" transform="translate(1032, 376)" filter="url(#workbenchShadowMd)" {...nodeProps('secops-soar', true)}>
        <polygon points="-8,154 228,154 240,168 -20,168" fill="#4a6b65" opacity="0.1" />
        <rect x="6" y="34" width="208" height="118" fill="#ffffff" stroke="#d3e2de" strokeWidth="1.4" />
        <polygon points="-4,10 224,10 218,38 2,38" fill="#4a6b65" stroke="#3b5752" strokeWidth="1.4" />
        <text x="110" y="29" textAnchor="middle" fill="#faf9f6" fontFamily="var(--font-mono)" fontSize="11.5" fontWeight="700">{LIVE_LAB_MANIFESTS['secops-soar'].id}</text>
        <rect x="20" y="48" width="180" height="58" rx="6" fill="#f4f8f7" stroke="#dae6e3" strokeWidth="1.1" />
        <text x="110" y="71" textAnchor="middle" fill="#1c1917" fontFamily="var(--font-sans)" fontSize="12" fontWeight="700">{LIVE_LAB_MANIFESTS['secops-soar'].domainLabel}</text>
        <text x="110" y="90" textAnchor="middle" fill="#4a6b65" fontFamily="var(--font-mono)" fontSize="10.8" fontWeight="600">{shortSocTier2}</text>
        <rect x="44" y="118" width="132" height="32" rx="6" fill="#f5f4f0" stroke="#d6d3cb" strokeWidth="1.1" />
        <text x="110" y="138" textAnchor="middle" fill="#1c1917" fontFamily="var(--font-sans)" fontSize="11" fontWeight="600">Inspect Lab →</text>
      </g>
      )}

      {showNode('resilience-tabletop') && (
      <g id="lab-node-resilience-tabletop" transform="translate(1288, 376)" filter="url(#workbenchShadowMd)" {...nodeProps('resilience-tabletop', true)}>
        <polygon points="-8,154 228,154 240,168 -20,168" fill="#4a6b65" opacity="0.1" />
        <rect x="6" y="34" width="208" height="118" fill="#ffffff" stroke="#d3e2de" strokeWidth="1.4" />
        <polygon points="-4,10 224,10 218,38 2,38" fill="#4a6b65" stroke="#3b5752" strokeWidth="1.4" />
        <text x="110" y="29" textAnchor="middle" fill="#faf9f6" fontFamily="var(--font-mono)" fontSize="11" fontWeight="700">{LIVE_LAB_MANIFESTS['resilience-tabletop'].id}</text>
        <rect x="20" y="48" width="180" height="58" rx="6" fill="#f4f8f7" stroke="#dae6e3" strokeWidth="1.1" />
        <text x="110" y="71" textAnchor="middle" fill="#1c1917" fontFamily="var(--font-sans)" fontSize="12" fontWeight="700">{LIVE_LAB_MANIFESTS['resilience-tabletop'].domainLabel}</text>
        <text x="110" y="90" textAnchor="middle" fill="#4a6b65" fontFamily="var(--font-mono)" fontSize="10.8" fontWeight="600">{shortCiso}</text>
        <rect x="44" y="118" width="132" height="32" rx="6" fill="#f5f4f0" stroke="#d6d3cb" strokeWidth="1.1" />
        <text x="110" y="138" textAnchor="middle" fill="#1c1917" fontFamily="var(--font-sans)" fontSize="11" fontWeight="600">Inspect Lab →</text>
      </g>
      )}

      {showNode('secops-resilience') && (
      <g id="lab-node-secops-resilience" transform="translate(972, 576)" filter="url(#workbenchShadowLg)" {...nodeProps('secops-resilience', true)}>
        <polygon points="-10,176 280,176 296,194 -26,194" fill="#4a6b65" opacity="0.12" />
        <rect x="8" y="38" width="254" height="138" fill="#ffffff" stroke="#d3e2de" strokeWidth="1.5" />
        <polygon points="-6,8 276,8 270,40 0,40" fill="#4a6b65" stroke="#3b5752" strokeWidth="1.5" />
        <text x="135" y="29" textAnchor="middle" fill="#faf9f6" fontFamily="var(--font-mono)" fontSize="12" fontWeight="700">{LIVE_LAB_MANIFESTS['secops-resilience'].id}</text>
        <rect x="22" y="52" width="226" height="68" rx="6" fill="#f4f8f7" stroke="#dae6e3" strokeWidth="1.2" />
        <text x="135" y="76" textAnchor="middle" fill="#1c1917" fontFamily="var(--font-sans)" fontSize="13" fontWeight="700">{LIVE_LAB_MANIFESTS['secops-resilience'].domainLabel}</text>
        <text x="135" y="95" textAnchor="middle" fill="#4a6b65" fontFamily="var(--font-mono)" fontSize="11" fontWeight="600">{shortSocLead}</text>
        <text x="135" y="110" textAnchor="middle" fill="#78716c" fontFamily="var(--font-sans)" fontSize="10">Trigger: Kieran Patel · MLSecOps</text>
        <rect x="64" y="134" width="142" height="34" rx="6" fill="#f5f4f0" stroke="#d6d3cb" strokeWidth="1.2" />
        <text x="135" y="155" textAnchor="middle" fill="#1c1917" fontFamily="var(--font-sans)" fontSize="11.5" fontWeight="600">Inspect Lab →</text>
      </g>
      )}

      {showNode('sase-tunnel') && (
      <g id="lab-node-sase-tunnel" transform="translate(1286, 576)" filter="url(#workbenchShadowLg)" {...nodeProps('sase-tunnel', true)}>
        <polygon points="-10,176 280,176 296,194 -26,194" fill="#4a6b65" opacity="0.12" />
        <rect x="8" y="38" width="254" height="138" fill="#ffffff" stroke="#d3e2de" strokeWidth="1.5" />
        <polygon points="-6,8 276,8 270,40 0,40" fill="#4a6b65" stroke="#3b5752" strokeWidth="1.5" />
        <text x="135" y="29" textAnchor="middle" fill="#faf9f6" fontFamily="var(--font-mono)" fontSize="12" fontWeight="700">{LIVE_LAB_MANIFESTS['sase-tunnel'].id}</text>
        <rect x="22" y="52" width="226" height="68" rx="6" fill="#f4f8f7" stroke="#dae6e3" strokeWidth="1.2" />
        <text x="135" y="76" textAnchor="middle" fill="#1c1917" fontFamily="var(--font-sans)" fontSize="13" fontWeight="700">{LIVE_LAB_MANIFESTS['sase-tunnel'].domainLabel}</text>
        <text x="135" y="95" textAnchor="middle" fill="#4a6b65" fontFamily="var(--font-mono)" fontSize="11" fontWeight="600">{shortNetAdmin}</text>
        <text x="135" y="110" textAnchor="middle" fill="#78716c" fontFamily="var(--font-sans)" fontSize="10">Trigger: Samira Al-Mansoor</text>
        <rect x="64" y="134" width="142" height="34" rx="6" fill="#f5f4f0" stroke="#d6d3cb" strokeWidth="1.2" />
        <text x="135" y="155" textAnchor="middle" fill="#1c1917" fontFamily="var(--font-sans)" fontSize="11.5" fontWeight="600">Inspect Lab →</text>
      </g>
      )}

      {/* CENTER ISLAND: JIT ACCESS ENROLLMENT */}
      <g
        id="desk-jit-enrollment"
        className="workbench-svg-node"
        role="button"
        tabIndex={0}
        onClick={onOpenAccessRegistration}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onOpenAccessRegistration();
          }
        }}
        filter="url(#workbenchShadowLg)"
      >
        <ellipse cx="800" cy="806" rx="168" ry="38" fill="#78716c" opacity="0.08" />
        <ellipse cx="800" cy="804" rx="148" ry="30" fill="#e7e4dc" stroke="#d6d3cb" strokeWidth="1.5" />
        <line x1="712" y1="538" x2="712" y2="660" stroke="#c7c3ba" strokeWidth="2.5" />
        <line x1="888" y1="538" x2="888" y2="660" stroke="#c7c3ba" strokeWidth="2.5" />
        <path d="M 678,510 C 678,490 922,490 922,510 L 922,544 C 922,564 678,564 678,544 Z" fill="url(#workbenchBannerGrad)" stroke="#d6d3cb" strokeWidth="1.5" />
        <text x="800" y="534" textAnchor="middle" fill="#1c1917" fontFamily="var(--font-sans)" fontSize="14" fontWeight="700" letterSpacing="0.4">
          JIT ACCESS ENROLLMENT
        </text>
        <rect x="738" y="592" width="124" height="58" rx="6" fill="#ffffff" stroke="#d6d3cb" strokeWidth="1.3" />
        <text x="800" y="615" textAnchor="middle" fill="#1c1917" fontFamily="var(--font-mono)" fontSize="10.5" fontWeight="700">12H PASS</text>
        <text x="800" y="634" textAnchor="middle" fill="#57534e" fontFamily="var(--font-sans)" fontSize="10">Entra OTP → Okta JIT</text>
        <path d="M 670,708 C 670,736 930,736 930,708 L 930,784 C 930,814 670,814 670,784 Z" fill="url(#workbenchBannerGrad)" stroke="#d6d3cb" strokeWidth="1.5" />
        <path d="M 664,706 C 664,734 936,734 936,706 C 936,690 664,690 664,706 Z" fill="#ffffff" stroke="#d6d3cb" strokeWidth="1.5" />
        <path d="M 675,782 C 675,808 925,808 925,782" fill="none" stroke="#d6d3cb" strokeWidth="1.3" opacity="0.8" />
        <text x="800" y="756" textAnchor="middle" fill="#1c1917" fontFamily="var(--font-sans)" fontSize="12" fontWeight="700" letterSpacing="0.3">
          {operatorName ? `CLEARED: ${operatorName.toUpperCase()}` : 'REGISTER FOR LAB ACCESS'}
        </text>
        <text x="800" y="775" textAnchor="middle" fill="#57534e" fontFamily="var(--font-mono)" fontSize="10" fontWeight="500">
          {operatorName ? '12H PASS ACTIVE · CLICK TO MANAGE' : 'CLICK TO GET 12H CONSOLE ACCESS'}
        </text>
      </g>

      {/* Quiet Warm-Stone Footer Legend */}
      <rect x="0" y="866" width="1600" height="34" fill="#f3f1ec" />
      <line x1="0" y1="866" x2="1600" y2="866" stroke="#e7e5e0" strokeWidth="1.2" />
      <text x="36" y="887" fill="#1c1917" fontFamily="var(--font-mono)" fontSize="11.5" fontWeight="700">
        0TRUST.DEV
      </text>
      <text x="800" y="887" textAnchor="middle" fill="#57534e" fontFamily="var(--font-sans)" fontSize="12">
        Click any lab to inspect its brief &amp; roles · Registration required for live consoles
      </text>
      <text x="1564" y="887" textAnchor="end" fill="#78716c" fontFamily="var(--font-mono)" fontSize="11.5" fontWeight="600">
        {totalCount} INTERACTIVE {totalCount === 1 ? 'LAB' : 'LABS'}
      </text>
    </svg>
  );
};
