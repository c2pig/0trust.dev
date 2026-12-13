export {
  DEFAULT_TURNSTILE_SITE_KEY,
  LabLeaseGuard
} from './LabLeaseGuard.js';
export type { LabLeaseGuardProps } from './LabLeaseGuard.js';

export {
  DEFAULT_SEAT_PALETTE,
  RoleSwitcherBar
} from './RoleSwitcherBar.js';
export type {
  RoleBadgeTone,
  RoleSeatBadge,
  RoleSeatItem,
  RoleSwitcherBarProps
} from './RoleSwitcherBar.js';

export { XRayTelemetryDrawer } from './XRayTelemetryDrawer.js';
export type {
  XRayDecodedProofSection,
  XRayTelemetryDrawerProps
} from './XRayTelemetryDrawer.js';

export { LabBriefModal } from './LabBriefModal.js';
export type { LabBriefModalProps, LabBriefTab } from './LabBriefModal.js';

export { fetchVerifiedUser, useVerifiedUser } from './useVerifiedUser.js';
export type {
  FetchVerifiedUserOptions,
  UseVerifiedUserOptions
} from './useVerifiedUser.js';

export { createLabViteConfig, resolveLabApiPort } from './vite.js';
export type { CreateLabViteConfigOptions } from './vite.js';

export type {
  ObservabilitySpan,
  VerifiedUserPayload,
  VerifiedUserState,
  XRayDecodedJwt,
  XRayScimDirectoryRecord
} from './types.js';

export {
  ApprovalDecisionCard,
  CodeProofBlock,
  InspectionDrawer,
  LocatedStepBanner,
  SegmentedControl,
  SelfDriveMissionStrip,
  StatusBadge,
  SurfaceCard,
  WorkbenchHeader
} from './ds/index.js';
export type {
  ApprovalDecisionCardProps,
  CodeProofBlockProps,
  InspectionDrawerProps,
  LocatedStepBannerProps,
  SegmentedControlProps,
  SegmentedOption,
  SelfDriveMission,
  SelfDriveMissionStep,
  SelfDriveMissionStripProps,
  StatusBadgeProps,
  StatusBadgeTone,
  SurfaceCardProps,
  WorkbenchHeaderProps
} from './ds/index.js';
