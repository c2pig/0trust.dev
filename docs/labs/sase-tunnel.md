# Lab 5 Architecture: Zero-Trust SASE & Browser-to-Origin Tunnel (`/sase-tunnel`)

> **Zoom Level:** 2.5 (Lab Assembly + Infrastructure Mapping)  
> **Parent Overview:** [`docs/ARCHITECTURE.md`](../ARCHITECTURE.md)  
> **Experience Archetype:** **Archetype C** (2-Seat Diagnose & Patch / POE: *Remote Staff · Browser & WARP Posture Simulator* ↔ *Network Sec · Access, Tunnel & Gateway DNS Console*)  
> **Architecture SVG:** [`sase_tunnel_architecture.svg`](https://github.com/c2pig/0trust-lab-sase-tunnel/blob/main/docs/diagrams/sase_tunnel_architecture.svg)

---

## 1. End-to-End 2-Seat SASE & Tunnel Architecture

```mermaid
flowchart TB
    subgraph Seats ["Archetype C: 2-Seat Browser-to-Origin & DNS Console (RoleSwitcherBar.tsx)"]
        S_Staff["Seat 1: Samira Al-Mansoor (Remote Staff · Endpoint Posture & Browser)"]
        S_Net["Seat 2: Carlos Mendez (Network Sec · Access, Tunnel & Gateway DNS Console)"]
    end

    subgraph Edge ["Same-Origin Routing (https://lab.0trust.dev/sase-tunnel)"]
        Router["0trust-lab-router (CF Worker · X-Lab-Router-Secret)"]
        Pages["Cloudflare Pages (Static SPA dist/)"]
        Router -->|"Static SPA"| Pages
    end

    subgraph CloudRun ["GCP Cloud Run API (/api/sase-tunnel/* · @c2pig/lab-runtime)"]
        Health["GET /api/sase-tunnel/health"]
        Access["POST /api/sase-tunnel/evaluate-access (WARP / Disk Encryption / Min OS + Direct Probe)"]
        Dns["POST /api/sase-tunnel/dns-resolve (Shadow-AI / C2 / Malware Sinkhole)"]
        Firestore["Firestore Native (kv_state · lab5:sase:<sessionId> · 1h TTL)"]
        Health & Access & Dns <--> Firestore
    end

    subgraph CloudflareOne ["Cloudflare One & Live DoH (Optional Live / Fallback)"]
        DoH["Cloudflare DNS-over-HTTPS (1.1.1.2 security.cloudflare-dns.com)"]
        Tunnel["cloudflared Outbound QUIC Tunnel (tun-cf-sase-sin-01 -> 10.24.0.14)"]
    end

    S_Staff & S_Net --> Router
    Router -->|"/api/sase-tunnel/*"| CloudRun
    Access -.->|"Connector Status"| Tunnel
    Dns -.->|"Live DoH Query"| DoH
```

---

## 2. Distributed Repo & Module Ownership

| Lab Stage & Seat | Plain-English Purpose | Owning File / Source | Provisioning Infrastructure |
| :--- | :--- | :--- | :--- |
| **Seat 1 (`remote-employee`) — Endpoint Posture & App Launcher** | Switch endpoint profiles (`managed-corp`, `unmanaged-byod`, `stale-os`), launch tunneled apps (`Internal ERP`, `Finance Ledger`, `SSH Bastion`), and test Gateway DNS egress | [`0trust-lab-sase-tunnel`](https://github.com/c2pig/0trust-lab-sase-tunnel) (`src/pages/SaseTunnelPage.tsx`, `src/engine/saseTunnelEngine.ts`) | `managed-infrastructure/modules/cloudflare-pages-lab?ref=v1.0.0` (SPA) |
| **Seat 2 (`net-admin`) — Access, Tunnel & Gateway DNS Console** | Enforce Cloudflare Access device posture gates (`require_warp`, `require_disk_encryption`, `require_min_os`), inspect `cloudflared` outbound-only status, and toggle DNS sinkholes | [`0trust-lab-sase-tunnel`](https://github.com/c2pig/0trust-lab-sase-tunnel) (`server/routes/{evaluate-access,dns-resolve,health}.ts`, `server/lib/saseAdapter.ts`) | `managed-infrastructure/modules/cloud-run-lab?ref=v1.0.0` + optional `cloudflare_zero_trust_tunnel_cloudflared` |
| **Shared Shell & Runtime** | `@c2pig/lab-{contracts,shell,runtime}` (`LabLeaseGuard`, `RoleSwitcherBar`, `XRayTelemetryDrawer`, `useVerifiedUser`, `FirestoreStateStore`) | [`0trust.dev`](https://github.com/c2pig/0trust.dev) | [`0trust-lab-sase-tunnel/infra/terraform`](https://github.com/c2pig/0trust-lab-sase-tunnel/tree/main/infra/terraform) (`gs://0trust-dev-tfstate`) |

---

## 3. Security Invariants Enforced

1. **Device Posture Fail-Closed (`403 CF_ACCESS_POSTURE_DENIED`)**: Unmanaged BYOD or stale OS endpoints are blocked at Cloudflare Access before any `cf-access-jwt-assertion` is minted.
2. **Zero Public Origin Ingress (`403 ORIGIN_NO_PUBLIC_INGRESS`)**: Direct-to-origin ingress probes confirm private origin `10.24.0.14` accepts zero inbound connections—traffic flows strictly over outbound-only `cloudflared` QUIC tunnels.
3. **Gateway DNS Sinkholing (`NXDOMAIN 0.0.0.0` / `HTTP 403`)**: Allowlisted preset categories (`SHADOW_AI_GENAI`, `COMMAND_AND_CONTROL`, `MALWARE`) are sinkholed at the edge using live Cloudflare Security DoH (`1.1.1.2`) with deterministic sandbox fallback.
4. **Hardened Runtime & Session Isolation**: Protected by constant-time `X-Lab-Router-Secret` validation, strict enum presets, `1h TTL` Firestore isolation (`lab5:sase:<sessionId>`), and W3C `traceparent` spans in `XRayTelemetryDrawer`.
