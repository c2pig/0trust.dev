# `@c2pig/lab-shell`

Shared Adaptive Lab Shell components, design-system primitives, CSS tokens, verified-user hook, and Vite config helper for `c2pig/0trust-lab-*` repositories.

## Exports

- `@c2pig/lab-shell`: `LabLeaseGuard`, `RoleSwitcherBar`, `XRayTelemetryDrawer`, `LabBriefModal`, `useVerifiedUser`, `fetchVerifiedUser`, `ds/*` components, and clean telemetry types.
- `@c2pig/lab-shell/ds`: Design-system primitives (`StatusBadge`, `SurfaceCard`, `CodeProofBlock`, `InspectionDrawer`, `ApprovalDecisionCard`).
- `@c2pig/lab-shell/vite`: `createLabViteConfig()`, `resolveLabApiPort()` (non-colliding `API_PORT = localDevPort + 1000`).
- `@c2pig/lab-shell/styles.css` (plus `./tokens.css` and `./shell.css`).
