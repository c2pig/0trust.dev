# 0trust.dev

### Enterprise Zero Trust Architecture & Autonomous AI Agent Systems
*Reference Architectures, Production Proofs of Concept, and Security Implementations across Cloud IAM, Cross-Cloud Delegation, and AI Governance.*

---

[![Zero Trust](https://img.shields.io/badge/Security-Zero%20Trust%20Architecture-blue.svg)](#the-architecture-blueprint)
[![AI Agent Security](https://img.shields.io/badge/AI%20Security-Constrained%20Delegation%20(OBO)-brightgreen.svg)](#2-machine--agent-identity)
[![Governance](https://img.shields.io/badge/Governance-Model%20Context%20Protocol%20(MCP)-purple.svg)](#3-runtime-governance--observability)
[![Platform IaC](https://img.shields.io/badge/Infrastructure-Terraform%20%2F%20HCL-orange.svg)](#5-foundation-infrastructure-as-code)

---

## Executive Thesis

As enterprises transition from passive generative AI (chatbots, Q&A) to **autonomous agentic workflows** operating directly against core systems of record (ERP, CRM, Databases), the fundamental security challenge changes:

> **AI Security is now an Identity & Access Management (IAM) problem.**

Giving an LLM broad administrative keys or naked user session tokens creates the **"Confused Deputy" vulnerability at machine speed**. This portfolio demonstrates a defense-in-depth architecture: establishing workforce identity baselines, cryptographic machine delegation (On-Behalf-Of flows), default-deny agent egress, and runtime governance.

---

## The Enterprise Ecosystem Blueprint

```mermaid
flowchart TD
    subgraph S1 ["1. Workforce Identity & Governance (IGA)"]
        direction TB
        User["Human Workforce User"]
        IdP["Identity Provider (Auth0 / Okta)"]
        SCIM["iam-demo: SCIM 2.0 Engine"]
        JML["iam-demo: JML Lifecycle Engine"]
        JIT["iam-demo: JIT Privileged Access (PIM)"]
        User --> IdP
        IdP --> SCIM
        SCIM --> JML
        JML --> JIT
    end

    subgraph S2 ["2. Enterprise System of Action"]
        NOW["now-erp-overlay-app"]
        SNOW["ServiceNow Workflows / ITSM"]
        HITL["Human-in-the-Loop Sign-off"]
        NOW --> SNOW
        NOW --> HITL
    end

    subgraph S3 ["3. Cross-Cloud Agent Identity (OBO)"]
        direction TB
        Frontdoor["Cloud Run Frontdoor (Token Stripping)"]
        GCP_GW["GCP Agent Gateway (Ingress Allow-list)"]
        Vertex["GCP Vertex AI Agent Engine"]
        GCP_Egress["GCP Agent Gateway (Default-Deny Egress)"]
        AWS_GW["AWS AgentCore Gateway (OAuth / JWT)"]
        Lambda["Downstream Target (AWS Lambda / ERP)"]

        Frontdoor --> GCP_GW
        GCP_GW --> Vertex
        Vertex --> GCP_Egress
        GCP_Egress --> AWS_GW
        AWS_GW --> Lambda
    end

    subgraph S4 ["4. Runtime Governance & Observability"]
        direction TB
        MCP["agent-governance: MCP Policy Proxy"]
        OBO_Trace["Distributed Traceparent (GCP CloudTrace ↔ AWS CloudWatch)"]
        Evals["Prompt & Tool Regression Evals"]
        MCP --> OBO_Trace
        MCP --> Evals
    end

    subgraph S5 ["5. Platform Infrastructure (IaC)"]
        direction TB
        Terraform["managed-infrastructure: Modular HCL Stacks"]
        Stack1["cross-cloud-trust (OIDC STS)"]
        Stack2["agent-runtime (Cloud Run / Vertex)"]
        Stack3["iam-zero-trust (SCIM / JIT Roles)"]
        Terraform --> Stack1
        Terraform --> Stack2
        Terraform --> Stack3
    end

    IdP -- "Auth0 Bearer Token" --> Frontdoor
    Frontdoor -- "Delegated Action" --> NOW
    Vertex -. "Governed by" .-> MCP
    Stack1 -. "Provisions Trust" .-> AWS_GW
    Stack2 -. "Provisions Engine" .-> Vertex
    Stack3 -. "Provisions Directory" .-> SCIM

    classDef core fill:#e8f0fe,stroke:#4285f4,stroke-width:2px;
    classDef agent fill:#fef7e0,stroke:#f9ab00,stroke-width:2px;
    classDef infra fill:#fce8e6,stroke:#ea4335,stroke-width:2px;
    classDef gov fill:#f3e8fd,stroke:#a142f4,stroke-width:2px;

    class S1,User,IdP,SCIM,JML,JIT core;
    class S3,Frontdoor,GCP_GW,Vertex,GCP_Egress,AWS_GW,Lambda agent;
    class S5,Terraform,Stack1,Stack2,Stack3 infra;
    class S4,MCP,OBO_Trace,Evals gov;
```

---

## The 5 Core Pillars

### 1. Agent Identity & Cross-Cloud Federation
* **Repository:** [`cross-cloud-agent-identity`](https://github.com/c2pig/cross-cloud-agent-identity)
* **Status:** `⭐ Showcase Ready`
* **Core Concepts:** On-Behalf-Of (OBO) token exchange, Token Stripping, Cross-cloud OIDC federation (GCP $\leftrightarrow$ AWS).
* **Summary:** Proves that an Auth0-authenticated user can trigger a GCP Vertex AI Agent Engine that invokes an AWS AgentCore Lambda target without the user's session token ever leaving the frontdoor. Enforces 4 security invariants with automated negative test suites.

### 2. Workforce Identity Governance (IGA) & Zero Trust
* **Repository:** [`iam-demo`](https://github.com/c2pig/iam-demo)
* **Status:** `⭐ Showcase Ready`
* **Core Concepts:** Joiner-Mover-Leaver (JML) lifecycle automation, SCIM 2.0 protocol implementation, Just-In-Time (JIT) privileged access management.
* **Summary:** Establishes the workforce identity baseline required for enterprise trust. Demonstrates event-driven employee provisioning, automated departmental transfer reconciliations, and time-bound, auto-revoking administrative elevation.

### 3. AI Runtime Governance & Observability
* **Repository:** [`agent-governance`](https://github.com/c2pig/agent-governance)
* **Status:** `⭐ Showcase Ready`
* **Core Concepts:** Model Context Protocol (MCP) policy interceptor, default-deny tool egress filters, distributed tracing (`traceparent`), guardrails regression testing.
* **Summary:** Acts as the policy control and audit plane for autonomous agents. Ensures that tool executions conform to corporate boundaries before invocation and formats audit events for forensic cross-cloud log joining.

### 4. Enterprise System of Action (Order-to-Cash & ServiceNow Fluent)
* **Repository:** [`now-erp-overlay-app`](https://github.com/c2pig/now-erp-overlay-app)
* **Status:** `⭐ Showcase Ready`
* **Core Concepts:** ServiceNow Fluent TypeScript SDK (`@servicenow/sdk`), AWS SigV4 signed Bedrock inference, 5-stage order-to-cash workflows, deterministic Human-in-the-Loop (HITL) release gates.
* **Summary:** An audited enterprise application overlay across 5 order-to-cash exception stages (`credit`, `order`, `fulfillment`, `invoice`, `cash`). Automated ServiceNow flows invoke Amazon Bedrock for advisory recommendations but are architecturally barred from releasing holds; financial release requires an authenticated decision callback. Includes dual audit trails joining ServiceNow events directly to AWS Bedrock request IDs.

### 5. Foundation Infrastructure as Code (Platform Engineering)
* **Repository:** [`managed-infrastructure`](https://github.com/c2pig/managed-infrastructure)
* **Status:** `⭐ Showcase Ready`
* **Core Concepts:** Modular HCL (Terraform/OpenTofu), decoupled multi-cloud stacks, automated `.env` contract generation.
* **Summary:** The underlying platform infrastructure that provisions and wires the entire ecosystem: AWS STS Web Identity OIDC providers, Google Cloud Run services, AgentCore Gateways, and isolated testbeds with single-command reproducibility.

---

## Additional Specialized Security & AI Repositories

| Repository | Focus Area | Deliverable Type |
| :--- | :--- | :--- |
| **[`attack-vector-navigator`](https://github.com/c2pig/attack-vector-navigator)** | **Offensive Security / TTP Simulation** | [Interactive Live Simulator](https://c2pig.github.io/attack-vector-navigator/) with 39 scenario-based attack chains (Active Directory, privesc, pivoting). |
| **[`ai-test-harness`](https://github.com/c2pig/ai-test-harness)** | **LLM Quality & Evaluation** | Published npm library ([`@ai-test-harness/core`](https://www.npmjs.com/package/@ai-test-harness/core)) supporting multi-tenant LLM testing on AWS Bedrock. |
| **[`quality-gate-demo`](https://github.com/c2pig/quality-gate-demo)** | **Automated Prompt CI/CD** | Automated prompt regression and evaluation pipeline using Promptfoo and GitHub Actions. |
| **[`terminal-gpt-mini`](https://github.com/c2pig/terminal-gpt-mini)** | **Edge LLM Tooling** | Minimal terminal chat for OpenAI-compatible APIs + local bash imitation model with automated training workflows. |

---

## Security Invariants Summary

Every project across this portfolio adheres to these core architectural invariants:

1. **Least Agency & Least Privilege:** Agents are granted only the minimum tool bindings and scopes required for their specific domain task.
2. **Never Forward Raw User Credentials:** User session credentials (Auth0 JWTs, SSO cookies) are terminated at the API perimeter; downstream agents use short-lived, constrained tokens.
3. **Default-Deny Egress:** Agents operating in cloud runtimes cannot establish arbitrary outbound network connections without explicit registration in an Agent Registry.
4. **Forensic Traceability:** Every downstream state mutation carries an unforgeable trace join (`correlation_id` + `initiating_user`) across cloud audit logs.

## Interactive Value-Stream Playgrounds (`0trust.dev/*`)

Rather than presenting 9 disconnected point-product pages, `0trust.dev` combines all **9 Enterprise AI & Cloud Security Capabilities** into **3 End-to-End Value Stream Playgrounds**. Visitors can execute a complete user/agent journey from Stage 1 $\to$ Stage 3 under a single `correlation_id`, or jump directly to any stage to inject red-team boundary attacks.

Full specification of the **Operating Model**, **Weekly Stateful Reset (`0 0 * * 0`)**, **Free-Tier Tech Stack ($0/mo)**, **Risk & Cost-Spike Controls**, and **3-Pane Playground UX** is documented in **[docs/EXPERIENCE_BLUEPRINT.md](docs/EXPERIENCE_BLUEPRINT.md)**. Updated Web App UX Flow and Cloudflare Edge/CI/CD Mermaid diagrams are maintained in **[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)**.

| Value Stream Route | Stage 1 | Stage 2 | Stage 3 | End-to-End User Journey |
| :--- | :--- | :--- | :--- | :--- |
| **`/workforce-journey`**<br/>*Workforce-to-Edge Zero Trust* | **Workforce IAM & JIT PAM**<br/>SCIM 2.0, JML, SoD & 15m JIT elevation ([`iam-demo`](https://github.com/c2pig/iam-demo)) | **Cloudflare CASB & SASE**<br/>WARP ZTNA posture, Shadow AI block & inline GenAI prompt DLP | **Okta for Security (ITP)**<br/>Shared Signals (SSF/CAEP), Entity Risk scoring & Universal Logout | Secures the human workforce operator from onboarding and device/edge inspection to mid-session threat containment. |
| **`/agentic-transaction`**<br/>*Autonomous Agent Transaction* | **Okta ID-JAG & Cross-Cloud OBO**<br/>IETF `oauth-id-jag+jwt` + GCP $\leftrightarrow$ AWS STS federation ([`cross-cloud-agent-identity`](https://github.com/c2pig/cross-cloud-agent-identity)) | **MCP Runtime Governance**<br/>JSON-RPC `tools/call` RBAC, regex DLP & HITL threshold gates ([`agent-governance`](https://github.com/c2pig/agent-governance)) | **ServiceNow Agentic ERP Overlay**<br/>5-stage Order-to-Cash, SigV4 Bedrock audit & callback release gate ([`now-erp-overlay-app`](https://github.com/c2pig/now-erp-overlay-app)) | Traces a single user request across cross-app/cloud delegation, MCP policy enforcement, and audited ERP execution. |
| **`/secops-resilience`**<br/>*Supply Chain & Runtime Kill Switch* | **Supply Chain Path-to-Prod**<br/>SLSA Level 3, Sigstore Cosign & CycloneDX **AI-BOM** admission gate | **Runtime Anomaly Tripwires**<br/>Indirect prompt injection canary trap & velocity loop detection | **3-Tier Agentic Kill Switch**<br/>Surgical MCP tool freeze, identity quarantine & global fleet circuit breaker | Pairs pre-deployment cryptographic provenance (*"Trust what you deploy"*) with millisecond runtime containment (*"Kill it when compromised"*). |

---

## Author & Engineering Contact

* **GitHub:** [@c2pig](https://github.com/c2pig)
* **Website:** [0trust.dev](https://0trust.dev)
* **Domain:** Cloud Security Architecture, Enterprise IAM / Zero Trust, Autonomous Agent Platforms.
