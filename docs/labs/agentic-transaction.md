# Lab 1 Architecture: Controlled AI Financial Actions (`/agentic-transaction`)

> **Zoom Level:** 2.5 (Lab Assembly + Infrastructure Mapping)  
> **Parent Overview:** [`docs/ARCHITECTURE.md`](../ARCHITECTURE.md)

---

## 1. End-to-End Lab + `managed-infrastructure` Zoom-In

```mermaid
flowchart TB
    User["Visitor / Employee (0trust.dev Lab UI)"]

    subgraph S1 ["Step 1: Scoped AI Access (cross-cloud-agent-identity)"]
        Auth0["Auth0 User JWT (Stripped at Frontdoor)"]
        Okta["Okta ID-JAG Scoped Pass (60s Expiry)"]
        GCP["GCP Vertex AI / Cloud Run Agent"]
        AWS_STS["AWS STS OIDC Federation (Read-Only Role)"]
        Auth0 -->|"Exchanged"| Okta
        Okta -->|"Delegated"| GCP
        GCP -->|"OIDC AssumeRole"| AWS_STS
    end

    subgraph S2 ["Step 2: Policy & Data Guardrails (agent-governance)"]
        MCP["MCP Policy Proxy (JSON-RPC tools/call)"]
        RBAC["Role Permission Check (RBAC)"]
        DLP["Secret & Card Scanner (Regex DLP)"]
        Gate["High-Value Escalation Gate (>$10K -> HITL)"]
        MCP --> RBAC --> DLP --> Gate
    end

    subgraph S3 ["Step 3: Human Manager Approval (now-erp-overlay-app)"]
        Bedrock["AWS Bedrock Advisory (SigV4 Signed)"]
        SNOW["ServiceNow ERP Overlay (Status: PROCESSING)"]
        Human["Human Manager Sign-Off (Callback Gate)"]
        Released["Order Released + Linked Audit Trail"]
        Bedrock --> SNOW --> Human --> Released
    end

    subgraph Infra ["Provisioned by managed-infrastructure (Terraform)"]
        TF_Trust["Stack: cross-cloud-trust (AWS OIDC + IAM Roles)"]
        TF_Runtime["Stack: agent-runtime (Cloud Run + Vertex + AgentCore)"]
        TF_Edge["Stack: 0trust.dev/infra/terraform (Cloudflare Pages + KV + DNS)"]
    end

    User --> Auth0
    AWS_STS --> MCP
    Gate --> Bedrock
    TF_Trust -.->|"Provisions"| AWS_STS
    TF_Runtime -.->|"Provisions"| GCP
    TF_Edge -.->|"Hosts"| User
```

---

## 2. Distributed Repo & Infrastructure Ownership

| Lab Stage | Plain-English Purpose | Owning Application Repo | Provisioning Infrastructure (`managed-infrastructure`) |
| :--- | :--- | :--- | :--- |
| **Step 1: Scoped AI Access** | Issue a short-lived, single-purpose pass without sharing user passwords | [`cross-cloud-agent-identity`](https://github.com/c2pig/cross-cloud-agent-identity) | `cross-cloud-trust` (AWS OIDC Provider & IAM Role) + `agent-runtime` (GCP Cloud Run / Vertex) |
| **Step 2: Policy & Data Guardrails** | Block leaked secrets/cards, enforce role limits, escalate high-value orders | [`agent-governance`](https://github.com/c2pig/agent-governance) | `agent-runtime` (MCP Policy Proxy & Default-Deny Egress) |
| **Step 3: Human Manager Approval** | AI recommends an action; only a human manager can approve & release | [`now-erp-overlay-app`](https://github.com/c2pig/now-erp-overlay-app) | `cross-cloud-trust` (Bedrock SigV4 IAM Role) + ServiceNow Fluent App |
| **Lab UI & Edge Sandbox** | Interactive 3-pane walkthrough + weekly reset state | [`0trust.dev`](https://github.com/c2pig/0trust.dev) | [`0trust.dev/infra/terraform`](../../infra/terraform) (Cloudflare Pages, KV, DNS) |

---

## 3. Security Invariants Enforced

1. **Raw User Login Never Leaves the Gateway**: Auth0 user tokens are stripped at the frontdoor; downstream services only see scoped passes.
2. **Default-Deny Tool & Secret Guardrails**: Any prompt containing secrets/payment cards or exceeding role permissions is blocked before reaching the model.
3. **Mandatory Human Sign-Off**: Automated AI flows can only set `PROCESSING` with an advisory note—only an authenticated human manager callback can set `RELEASED`.
4. **End-to-End Traceability**: Every step, block, and approval shares a single `correlation_id` and `traceparent`.
