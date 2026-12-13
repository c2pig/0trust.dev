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
  /** One plain sentence per entry in `flow`, same order. Shown when a step is hovered or focused. */
  flowExplain: string[];
  /** For each flow step, the index in `roles` of the person acting in it. */
  flowRole: number[];
  /** One plain sentence per entry in `roles`, same order. Shown after "Your role: <name>." */
  roleExplain: string[];
  /** Shown when the "You play" line itself is hovered or focused. */
  rolesIntro: string;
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
      "agent-federated-identity",
      "ai-secops"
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
    "flowRole": [0, 1, 0],
    "flowExplain": [
      "You ask the AI assistant to do a task for you, in plain words.",
      "Before anything runs, a gateway checks who is asking, what the assistant may do and whether the request looks like an attack.",
      "The assistant uses a business tool with only the rights this one task needs, not everything you can do."
    ],
    "roleExplain": [
      "You use an AI assistant for sales work. You see it act for you without ever holding your password, and you see a stolen long-lived token refused.",
      "You watch the assistant's activity, see a poisoned support ticket get blocked, and can shut down one misbehaving session without stopping everyone.",
      "You own the money side of the business. You see that the assistant works within limits that protect payments and records."
    ],
    "rolesIntro": "You switch between three people in this department to see how limits on an AI assistant look to each of them.",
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
    "flowRole": [0, 1, 0, 2],
    "flowExplain": [
      "You ask for admin rights for one specific job and say why. Nothing is granted yet.",
      "A different person has to say yes. You cannot approve your own request.",
      "Once approved, the rights switch on for 15 minutes, and every use is checked.",
      "The rights switch off on their own, so nobody keeps standing admin access."
    ],
    "roleExplain": [
      "You are an employee who needs temporary admin rights. You make the request, and you see what happens when you try to approve it yourself.",
      "You review the request and approve or decline it. You see what is asked, for how long and why.",
      "You watch for sign-ins that look wrong, such as impossible travel, and can end a session at once. Emergency access needs a second person to agree."
    ],
    "rolesIntro": "You switch between three people in this department to see the same access request from each side.",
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
    "flowRole": [0, 1, 1, 1],
    "flowExplain": [
      "An engineer proposes a change to the code. Nothing ships yet.",
      "An automatic check scans the change for leaked keys and insecure settings, and blocks it if it finds any.",
      "A clean change gets a digital signature that says it passed.",
      "The signed result is kept as evidence an auditor can check later."
    ],
    "roleExplain": [
      "You are the engineer who submits changes. You send in risky ones and a clean one, and see which are stopped.",
      "You own the rules that decide what may ship. You watch the gate block bad changes and see compliance checks fail when the live setup drifts from the rules."
    ],
    "rolesIntro": "You switch between two people in this department to see a release from the engineer's side and the gatekeeper's side.",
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
    "minutes": 10,
    "flowShort": ["Signal", "Rule", "Response"],
    "flowRole": [0, 1, 1],
    "flowExplain": [
      "Something happens that might matter, like a sign-in from an unmanaged laptop or an upload of customer data.",
      "A detection rule decides whether the signal is a real problem.",
      "The system responds at once, for example by blocking, masking the sensitive part or starting a playbook, without waiting for a person."
    ],
    "roleExplain": [
      "You work from home. You try an unmanaged laptop and a risky website, and see them blocked while a managed device works.",
      "You watch the alerts and the automatic response, and see how quickly an attack is contained.",
      "You look after customer data. You see secrets masked on upload, and see that deleting one customer's key only affects that customer."
    ],
    "rolesIntro": "You switch between three people in this department to see one incident from the employee, the analyst and the data owner.",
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
    "minutes": 10,
    "flowShort": ["Draft", "Approve", "Verify"],
    "flowRole": [0, 1, 0, 2],
    "flowExplain": [
      "The procurement agent prepares an order, but it cannot pay for anything on its own.",
      "A person approves the exact order. The approval works once and only for what was shown.",
      "The business system records the order and the payment.",
      "An auditor checks the tamper-proof record to see who decided what."
    ],
    "roleExplain": [
      "You ask the agent to buy something. You see it draft the order and get refused when it tries to pay without approval.",
      "You are the person who says yes to a payment. You see what you approve, and an invoice that does not match the order gets held.",
      "You check the record after the fact. You can export a tamper-proof trail and see that edits to it are detected."
    ],
    "rolesIntro": "You switch between three people in this department to see how an AI-prepared payment is requested, approved and audited.",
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
  },
  "ai-secops": {
    "department": "Security Operations AI",
    "title": "Chat-first AI SecOps analyst",
    "tags": [
      "Cited triage",
      "Injection defense",
      "Human approval",
      "Auditable chain"
    ],
    "summary": "An AI analyst can speed up incident triage, but attackers poison logs and LLMs hallucinate. Citations, read-only skills and human-signed playbooks keep response safe.",
    "goal": "Let an AI SecOps specialist investigate alerts in chat while humans approve every containment run.",
    "steps": [
      "Replay an attack and ask what happened. Uncited claims are withheld.",
      "Approve a containment plan as the on-call lead while read-only roles are refused.",
      "Feed poisoned log headers and verify the agent never alters alert rules."
    ],
    "roles": [
      "On-call lead",
      "Auditor"
    ],
    "minutes": 10,
    "flowShort": ["Triage", "Approve", "Audit"],
    "flowRole": [0, 0, 1],
    "flowExplain": [
      "You replay recorded telemetry and chat with the specialist, which answers only from cited events.",
      "You approve an exact containment plan so the orchestration workflow runs with a signed assertion.",
      "An auditor checks the hash-chained trail linking alert, case, approval and workflow run."
    ],
    "roleExplain": [
      "You investigate alerts in chat, inspect event citations, and sign off on reversible containment actions.",
      "You hold read-only audit access. You cannot approve containment, and you verify the signed chain end to end."
    ],
    "rolesIntro": "You switch between the on-call security lead and an auditor to see AI triage, human sign-off and chain verification.",
    "flow": [
      "Agent triages",
      "Lead approves",
      "Auditor verifies"
    ],
    "forEngineers": "Read-only skill templates, citation validator, untrusted-data framing, single-use KMS approvals, asymmetric workflow signatures, and hash-chained ledger.",
    "diagram": {
      "summary": "The chat desk talks to a read-only skill server behind an egress gateway. Containment runs only after a human approves exact arguments.",
      "columns": [
        {
          "label": "Browser and edge",
          "nodes": [
            {
              "name": "Analyst chat desk and control plane",
              "detail": "Web app"
            },
            {
              "name": "Cloudflare Access",
              "detail": "Sign-in and pass"
            },
            {
              "name": "Router",
              "detail": "Checks pass, traces call"
            }
          ]
        },
        {
          "label": "Application",
          "nodes": [
            {
              "name": "Agent runtime",
              "detail": "Read and propose only",
              "external": true
            },
            {
              "name": "Skill server and guards",
              "detail": "Citations and injection scan"
            },
            {
              "name": "Approval service",
              "detail": "Single-use human sign-off"
            }
          ]
        },
        {
          "label": "Automation and keys",
          "nodes": [
            {
              "name": "Workflow orchestration",
              "detail": "Asymmetric signed runs",
              "external": true
            },
            {
              "name": "Cloud KMS",
              "detail": "Signing keys"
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
              "name": "Immutable evidence",
              "detail": "Merkle sealed"
            },
            {
              "name": "Grafana Cloud",
              "detail": "Service map and traces",
              "external": true
            }
          ]
        }
      ]
    }
  }
};
