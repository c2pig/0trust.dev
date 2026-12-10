/**
 * Visitor-facing content for the 0trust.dev home page and the lab.0trust.dev hub.
 * Keyed by workbench id. The workbench catalog stays the source of truth for
 * routes, repos and status; this file only holds the words and the popup diagrams.
 * Keep diagrams generic: no secrets, project ids, internal hostnames, key or account names.
 */
import type { WorkbenchId } from './workbenchCatalog';

export interface DiagramNode {
  name: string;
  detail: string;
  /** External service (drawn with a dashed border). */
  external?: boolean;
}

export interface DiagramColumn {
  label: string;
  nodes: DiagramNode[];
}

export interface HubContent {
  department: string;
  title: string;
  tags: string[];
  /** One sentence on the home page: the situation, the challenge and why it matters. */
  summary: string;
  /** Goal sentence on the lab page. */
  goal: string;
  steps: string[];
  roles: string[];
  minutes: number;
  flow: string[];
  /** Three-word version of the flow for compact cards. */
  flowShort: string[];
  forEngineers: string;
  firstPick?: boolean;
  diagram: { summary: string; columns: DiagramColumn[] };
}

export interface HubTrack {
  letter: string;
  title: string;
  blurb: string;
  workbenchIds: WorkbenchId[];
}

export const HUB_TRACKS: HubTrack[] = [
  {
    "letter": "A",
    "title": "Identity & Access",
    "blurb": "Short-lived, tightly scoped access for people.",
    "workbenchIds": [
      "workforce-identity"
    ]
  },
  {
    "letter": "B",
    "title": "Agentic AI",
    "blurb": "Letting AI act for people, within limits.",
    "workbenchIds": [
      "agentic-ai",
      "agent-federated-identity"
    ]
  },
  {
    "letter": "C",
    "title": "Build, Data & Response",
    "blurb": "Safe releases, protected data and automatic containment.",
    "workbenchIds": [
      "devsecops-supply-chain",
      "sase-data-secops"
    ]
  }
];

export const HUB_CONTENT: Record<WorkbenchId, HubContent> = {
  "agentic-ai": {
    "department": "Sales Operations",
    "title": "AI with guardrails",
    "tags": [
      "Delegated access",
      "MCP gateway",
      "Prompt-injection defense",
      "Kill switch"
    ],
    "summary": "An AI assistant needs access to be useful, but a stolen key can turn it against the company. Limits keep it useful without letting it do everything its user can.",
    "goal": "Show that an AI assistant can act for you without holding your password.",
    "steps": [
      "Try a stolen long-lived token. It is refused.",
      "Feed the assistant a poisoned support ticket. It is blocked.",
      "Shut down one misbehaving session, not everyone's."
    ],
    "roles": [
      "Sales rep",
      "AI security",
      "Finance manager"
    ],
    "minutes": 10,
    "flowShort": ["Ask", "Gateway", "Limited run"],
    "flow": [
      "User asks",
      "AI gateway checks",
      "Tool runs with limited rights"
    ],
    "forEngineers": "Scoped on-behalf-of tokens, tool schema pinning, three-level kill switch. Gateway: Cloudflare AI Gateway, Model Armor.",
    "diagram": {
      "summary": "The assistant calls tools only through the gateway, which checks policy and a signed token before the ERP tool runs.",
      "columns": [
        {
          "label": "Browser and edge",
          "nodes": [
            {
              "name": "Task screen and security view",
              "detail": "Web app"
            },
            {
              "name": "Cloudflare Access",
              "detail": "Sign-in and pass"
            },
            {
              "name": "Router",
              "detail": "Checks the pass, adds identity"
            }
          ]
        },
        {
          "label": "Application",
          "nodes": [
            {
              "name": "AI gateway",
              "detail": "Screens prompts"
            },
            {
              "name": "Tool gateway",
              "detail": "Policy check"
            },
            {
              "name": "ERP tool server",
              "detail": "Locked to the gateway"
            }
          ]
        },
        {
          "label": "Cloud services",
          "nodes": [
            {
              "name": "Vertex AI Gemini",
              "detail": "Model and prompt screening",
              "external": true
            },
            {
              "name": "Cloud KMS",
              "detail": "Signs delegation tokens"
            },
            {
              "name": "Firestore",
              "detail": "Sessions, tool registry"
            }
          ]
        },
        {
          "label": "Records",
          "nodes": [
            {
              "name": "Session events",
              "detail": "Signed revocations"
            },
            {
              "name": "Grafana Cloud",
              "detail": "Traces",
              "external": true
            }
          ]
        }
      ]
    }
  },
  "workforce-identity": {
    "department": "IT & Identity",
    "title": "Just-in-time admin access",
    "tags": [
      "Privileged access (PAM)",
      "Least privilege",
      "Joiner-mover-leaver",
      "Break-glass"
    ],
    "summary": "Standing admin accounts are the easiest thing to steal. Short-lived, approved access means a stolen account stops being a lasting foothold.",
    "goal": "Replace permanent admin access with rights that last 15 minutes and need a second person.",
    "steps": [
      "Ask for access, and see a self-approval refused.",
      "Flag an impossible-travel sign-in and watch the session end instantly.",
      "Open emergency access only when two people agree."
    ],
    "roles": [
      "Finance user",
      "Manager",
      "Security analyst"
    ],
    "minutes": 10,
    "flowShort": ["Request", "Approve", "15 min"],
    "flow": [
      "Request",
      "Manager approves",
      "15-minute access",
      "Expires"
    ],
    "forEngineers": "SCIM lifecycle, OPA separation-of-duties rule, KMS-signed grants, session revocation signals, WebAuthn two-person unlock.",
    "diagram": {
      "summary": "A broker grants access for 15 minutes, and every protected call checks the session is still valid.",
      "columns": [
        {
          "label": "Browser and edge",
          "nodes": [
            {
              "name": "ERP, SRE and identity screens",
              "detail": "Web app"
            },
            {
              "name": "Cloudflare Access",
              "detail": "Sign-in and pass"
            },
            {
              "name": "Router",
              "detail": "Checks the pass, adds identity"
            }
          ]
        },
        {
          "label": "Application",
          "nodes": [
            {
              "name": "Directory and rules",
              "detail": "Separation of duties"
            },
            {
              "name": "Access broker",
              "detail": "15-minute grants"
            },
            {
              "name": "Finance ERP",
              "detail": "Locked to the broker"
            }
          ]
        },
        {
          "label": "Cloud services",
          "nodes": [
            {
              "name": "Cloud KMS",
              "detail": "Signs tokens and revocations"
            },
            {
              "name": "Cloudflare R2",
              "detail": "Backups that cannot be altered",
              "external": true
            },
            {
              "name": "Firestore",
              "detail": "Sessions, two-person state"
            }
          ]
        },
        {
          "label": "Records",
          "nodes": [
            {
              "name": "Audit log",
              "detail": "Approvals, revocations"
            },
            {
              "name": "Grafana Cloud",
              "detail": "Traces",
              "external": true
            }
          ]
        }
      ]
    }
  },
  "devsecops-supply-chain": {
    "department": "Engineering",
    "title": "Secure releases",
    "tags": [
      "Supply chain",
      "Policy as code",
      "Artifact signing",
      "Continuous compliance"
    ],
    "summary": "One leaked key in a pull request can reach every customer once code ships. Checking each change before release catches problems while they are cheap.",
    "goal": "Stop risky changes before they ship, and produce evidence an auditor accepts.",
    "steps": [
      "Submit pull requests with a leaked key and an insecure setting. Both are blocked.",
      "Watch a clean build get a signed approval.",
      "See compliance checks fail when the live setup drifts."
    ],
    "roles": [
      "Release engineer",
      "Security gatekeeper"
    ],
    "minutes": 10,
    "flowShort": ["PR", "Gate", "Signed"],
    "flow": [
      "Pull request",
      "Policy gate",
      "Signed approval",
      "Audit evidence"
    ],
    "forEngineers": "OPA/Rego compiled to WASM, SBOM and secret scanning, Cloud KMS attestation, ISO 27001 and NIST mapping.",
    "diagram": {
      "summary": "Pull requests are scanned and judged by a policy gate. A separate collector compares live cloud settings with the baseline.",
      "columns": [
        {
          "label": "Browser and edge",
          "nodes": [
            {
              "name": "Pull request and cloud screens",
              "detail": "Web app"
            },
            {
              "name": "Cloudflare Access",
              "detail": "Sign-in and pass"
            },
            {
              "name": "Router",
              "detail": "Checks the pass, adds identity"
            }
          ]
        },
        {
          "label": "Application",
          "nodes": [
            {
              "name": "Scanner pipeline",
              "detail": "Sample findings"
            },
            {
              "name": "Admission gate",
              "detail": "Policy compiled to WASM"
            },
            {
              "name": "Compliance gate",
              "detail": "Compares live settings"
            }
          ]
        },
        {
          "label": "Cloud services",
          "nodes": [
            {
              "name": "Cloud KMS",
              "detail": "Signs approvals"
            },
            {
              "name": "Sigstore Rekor",
              "detail": "Optional public log",
              "external": true
            },
            {
              "name": "Firestore",
              "detail": "Decisions, history"
            }
          ]
        },
        {
          "label": "Records",
          "nodes": [
            {
              "name": "Signed approvals",
              "detail": ""
            },
            {
              "name": "Evidence digest",
              "detail": "Control mapping"
            },
            {
              "name": "Grafana Cloud",
              "detail": "Traces",
              "external": true
            }
          ]
        }
      ]
    }
  },
  "sase-data-secops": {
    "department": "Security Operations",
    "title": "Protect data and respond fast",
    "tags": [
      "SASE",
      "Data loss prevention",
      "Bring-your-own-key",
      "Automated response"
    ],
    "summary": "Attacks move faster than a person can respond. Automatic blocking and masking contain the damage in seconds, and one customer's data stays separate from another's.",
    "goal": "Keep sensitive data safe, and respond to an attack without waiting for a person.",
    "steps": [
      "Block an unmanaged laptop and a risky website.",
      "Upload customer data and see secrets caught and masked.",
      "Delete one customer's key. Only that customer's data is lost."
    ],
    "roles": [
      "Remote employee",
      "Security analyst",
      "Data owner"
    ],
    "minutes": 12,
    "flowShort": ["Signal", "Rule", "Response"],
    "flow": [
      "Signal",
      "Detection rule",
      "Automatic response"
    ],
    "forEngineers": "Cloud DLP, per-tenant keys, Sigma rules, Tines playbook with signed callback.",
    "diagram": {
      "summary": "Device and DNS rules guard a private origin. Data is inspected and encrypted per customer, and alerts start an automated playbook.",
      "columns": [
        {
          "label": "Browser and edge",
          "nodes": [
            {
              "name": "Employee desktop, data portal, SOC console",
              "detail": "Web app"
            },
            {
              "name": "Cloudflare Access",
              "detail": "Sign-in and pass"
            },
            {
              "name": "Router",
              "detail": "Checks the pass, adds identity"
            }
          ]
        },
        {
          "label": "Application",
          "nodes": [
            {
              "name": "Device and DNS gate",
              "detail": "Blocks risky devices and sites"
            },
            {
              "name": "Private origin",
              "detail": "No public access"
            },
            {
              "name": "Detection engine",
              "detail": "Rules on live signals"
            }
          ]
        },
        {
          "label": "Cloud services",
          "nodes": [
            {
              "name": "Cloud DLP",
              "detail": "Finds and masks data"
            },
            {
              "name": "Cloud KMS",
              "detail": "One key per customer"
            },
            {
              "name": "Tines",
              "detail": "Automated playbook",
              "external": true
            }
          ]
        },
        {
          "label": "Records",
          "nodes": [
            {
              "name": "Incident log",
              "detail": "Append-only"
            },
            {
              "name": "Grafana Cloud",
              "detail": "Traces",
              "external": true
            }
          ]
        }
      ]
    }
  },
  "agent-federated-identity": {
    "department": "Finance",
    "title": "Auditable procurement agents",
    "tags": [
      "Agent identity",
      "Human approval",
      "Separation of duties",
      "Audit trail"
    ],
    "summary": "Letting an AI move money is risky when nobody can tell who approved what. A human approval on every payment lets you prove to an auditor who decided.",
    "goal": "Let a procurement agent create orders while a human approves every payment.",
    "steps": [
      "See the agent refused when it tries to pay on its own.",
      "Watch an invoice that does not match the order get held.",
      "Export a tamper-proof trail for an auditor."
    ],
    "roles": [
      "Procurement user",
      "Approver",
      "Auditor"
    ],
    "minutes": 15,
    "flowShort": ["Draft", "Approve", "Verify"],
    "flow": [
      "Agent drafts",
      "Human approves",
      "ERP records",
      "Auditor verifies"
    ],
    "forEngineers": "Delegated identity exchange, five-minute tokens, approval bound to exact arguments, signed hash-chained ledger. ServiceNow and an ERP clone.",
    "firstPick": true,
    "diagram": {
      "summary": "The agent runs on Google Agent Engine. Every action goes through a token broker, a policy gateway and, for risky steps, a human approval.",
      "columns": [
        {
          "label": "Browser and edge",
          "nodes": [
            {
              "name": "Procurement desk and agent control plane",
              "detail": "Web app"
            },
            {
              "name": "Cloudflare Access",
              "detail": "Sign-in and pass"
            },
            {
              "name": "Router",
              "detail": "Checks the pass, adds identity"
            }
          ]
        },
        {
          "label": "Application",
          "nodes": [
            {
              "name": "Agent runtime",
              "detail": "Vertex AI Agent Engine",
              "external": true
            },
            {
              "name": "Token broker and gateway",
              "detail": "Limits, audience, revocation"
            },
            {
              "name": "Approval service",
              "detail": "Human sign-off, single use"
            }
          ]
        },
        {
          "label": "Targets and services",
          "nodes": [
            {
              "name": "ServiceNow",
              "detail": "Workflow",
              "external": true
            },
            {
              "name": "ERP clone",
              "detail": "Source of truth"
            },
            {
              "name": "Cloud KMS",
              "detail": "Three signing keys"
            }
          ]
        },
        {
          "label": "Records",
          "nodes": [
            {
              "name": "Signed ledger",
              "detail": "Hash-chained"
            },
            {
              "name": "Evidence export",
              "detail": "ISO 27001, SOX"
            },
            {
              "name": "Grafana Cloud",
              "detail": "Traces",
              "external": true
            }
          ]
        }
      ]
    }
  }
};
