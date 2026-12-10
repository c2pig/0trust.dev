/**
 * Role dashboards and alert rules as code (J09 phase 2). Every query reads the JSON body of the log records the platform emits
 * (`| json`), so nothing depends on how Grafana renames OTLP attributes:
 *   engine decisions  schema "afi.event/v1"            (Workbench 5, services/telemetry)
 *   edge signals      body {event,outcome,reason,...}   (router, securitySignals.ts)
 *   sign-ins          body {event_id,source,outcome...} (scripts/telemetry/signin-poller.mjs)
 * Grafana is operational telemetry. The Auditor dashboard shows control status and links to evidence; it is never the evidence.
 */
const LOKI = { type: 'loki', uid: 'grafanacloud-logs' };
const TEMPO = { type: 'tempo', uid: 'grafanacloud-traces' };
const PROM = { type: 'prometheus', uid: 'grafanacloud-prom' };

const ENGINE = '{service_name=~"zerotrust-lab-agent-p2p|agent-federated-identity"} |= "afi.event/v1" | json';
const ROUTER = '{service_name="0trust-lab-router"} |= "\\"event\\":" | json';
const SIGNIN = '{service_name="0trust-signin-poller"}';

let nextId = 1;
const target = (expr, extra = {}) => ({ refId: 'A', datasource: LOKI, expr, queryType: 'range', ...extra });
const base = (type, title, x, y, w, h, description) => ({ id: nextId++, type, title, description, gridPos: { x, y, w, h } });

const stat = (title, expr, x, y, { color = 'green', description, thresholds } = {}) => ({
  ...base('stat', title, x, y, 6, 4, description), datasource: LOKI, targets: [target(expr, { queryType: 'instant' })],
  options: { reduceOptions: { calcs: ['lastNotNull'] }, colorMode: 'background' },
  fieldConfig: { defaults: { unit: 'short', noValue: '0', thresholds: { mode: 'absolute', steps: thresholds ?? [{ color, value: null }] } }, overrides: [] }
});
const series = (title, expr, x, y, w = 12, description, legend = '{{reason_code}}') => ({
  ...base('timeseries', title, x, y, w, 8, description), datasource: LOKI, targets: [target(expr, { legendFormat: legend })],
  fieldConfig: { defaults: { custom: { drawStyle: 'bars', stacking: { mode: 'normal' } } }, overrides: [] }
});
const logs = (title, expr, x, y, w = 24, description) => ({
  ...base('logs', title, x, y, w, 9, description), datasource: LOKI, targets: [target(expr)],
  options: { showTime: true, wrapLogMessage: true, sortOrder: 'Descending' }
});
const traces = (title, query, x, y, w = 24, description) => ({
  ...base('table', title, x, y, w, 9, description), datasource: TEMPO, targets: [{ refId: 'A', datasource: TEMPO, queryType: 'traceql', query, limit: 50, tableType: 'spans' }]
});
const prom = (title, expr, x, y, w = 12, description, legend = '{{signal}} {{result}}') => ({
  ...base('timeseries', title, x, y, w, 8, description), datasource: PROM, targets: [{ refId: 'A', datasource: PROM, expr, legendFormat: legend }]
});

const dash = (uid, title, tags, panels, description) => ({
  uid, title, tags: ['0trust', 'role', ...tags], description, timezone: 'browser', schemaVersion: 39, version: 1, editable: true,
  time: { from: 'now-24h', to: 'now' }, refresh: '1m', panels, templating: { list: [] }, annotations: { list: [] }
});

export function buildDashboards() {
  nextId = 1;
  const eng = (filter, win = '$__auto') => `sum by (reason_code) (count_over_time(${ENGINE} | ${filter} [${win}]))`;
  const security = dash('0trust-role-security', '0trust Security (SOC and detection)', ['security'], [
    stat('Critical decisions (period)', `sum(count_over_time(${ENGINE} | severity="critical" [$__range]))`, 0, 0, { color: 'red', thresholds: [{ color: 'green', value: null }, { color: 'red', value: 1 }], description: 'Scope escalation, SoD violation, approval replay, tamper, evidence gap, failed ledger writes.' }),
    stat('Denials (period)', `sum(count_over_time(${ENGINE} | decision="deny" [$__range]))`, 6, 0, { color: 'orange', thresholds: [{ color: 'green', value: null }, { color: 'orange', value: 1 }] }),
    stat('E2E token used outside CI', `sum(count_over_time(${ROUTER} | event="e2e.bypass" | severity="critical" [$__range]))`, 12, 0, { color: 'red', thresholds: [{ color: 'green', value: null }, { color: 'red', value: 1 }], description: 'Any value above 0 is an incident: rotate the E2E service token.' }),
    stat('Ledger write failures', `sum(count_over_time(${ENGINE} | type="ledger.append_failed" [$__range]))`, 18, 0, { color: 'red', thresholds: [{ color: 'green', value: null }, { color: 'red', value: 1 }], description: 'Demo fails open, so a failure means an evidence gap.' }),
    series('Denials by reason code', eng('decision="deny"'), 0, 4, 12, 'Stable reason codes, not HTTP status.'),
    series('Decisions by system and outcome', `sum by (system, decision) (count_over_time(${ENGINE} [$__auto]))`, 12, 4, 12, undefined, '{{system}} {{decision}}'),
    series('Turnstile lease outcomes', `sum by (outcome, reason) (count_over_time(${ROUTER} | event="turnstile.lease" [$__auto]))`, 0, 12, 12, 'Bot pressure and a broken lease flow show here.', '{{outcome}} {{reason}}'),
    series('Lease denials on API calls', `sum by (reason) (count_over_time(${ROUTER} | event="lease.denied" [$__auto]))`, 12, 12, 12, undefined, '{{reason}}'),
    series('Sign-in failures by source', `sum by (source) (count_over_time(${SIGNIN} |= "edge.signin" | json | outcome="failure" [$__auto]))`, 0, 20, 12, 'Cloudflare Access and Okta. Users are pseudonyms.', '{{source}}'),
    series('Top failing users (pseudonym)', `topk(10, sum by (user) (count_over_time(${SIGNIN} |= "edge.signin" | json | outcome="failure" [$__range])))`, 12, 20, 12, 'Bursts here are brute force or a broken client.', '{{user}}'),
    logs('Critical and denied decisions', `${ENGINE} | severity=~"critical|warn" | decision="deny" or severity="critical"`, 0, 28, 24, 'Newest first. Open the trace from trace_id.'),
    logs('Edge security events', `${ROUTER} | severity=~"critical|warn"`, 0, 37, 24)
  ], 'Identity, delegation and access path abuse.');

  const sre = dash('0trust-role-engineering-sre', '0trust Engineering and SRE', ['engineering', 'sre'], [
    stat('Decisions (period)', `sum(count_over_time(${ENGINE} [$__range]))`, 0, 0),
    stat('Events not written to the ledger', `sum(count_over_time(${ENGINE} | ledger_written="false" | type!~"ledger.append_failed" [$__range]))`, 6, 0, { description: 'Includes actions while the ledger policy is off (the broken-by-default missions). A rise with the policy on is a fault.' }),
    stat('Ledger append failures', `sum(count_over_time(${ENGINE} | type="ledger.append_failed" [$__range]))`, 12, 0, { color: 'red', thresholds: [{ color: 'green', value: null }, { color: 'red', value: 1 }] }),
    stat('Unclassified reason codes', `sum(count_over_time(${ENGINE} | reason_code="UNCLASSIFIED" [$__range]))`, 18, 0, { color: 'orange', thresholds: [{ color: 'green', value: null }, { color: 'orange', value: 1 }], description: 'The engine produced an outcome code that is not in the taxonomy.' }),
    series('Allow, deny and pending over time', `sum by (decision) (count_over_time(${ENGINE} [$__auto]))`, 0, 4, 12, undefined, '{{decision}}'),
    series('Ledger append latency p95 (ms)', `quantile_over_time(0.95, ${ENGINE} | ledger_append_ms!="" | unwrap ledger_append_ms [$__auto])`, 12, 4, 12, 'KMS sign plus append.', 'p95'),
    prom('Exporter health (engine to Grafana)', 'sum by (signal, result) (increase(afi_otlp_export_total[$__rate_interval]))', 0, 12, 12, 'Drops and errors mean telemetry is incomplete. The count also shows on /status.'),
    series('Request status by service (edge and runtime)', `sum by (service_name) (count_over_time({service_name=~"0trust-.*|zerotrust-lab-.*"} | json | status=~"5.." [$__auto]))`, 12, 12, 12, '5xx per service from the per-request logs.', '{{service_name}}'),
    traces('Engine spans (task, broker, gateway, approval, ledger)', '{ name =~ "task|broker.exchange|gateway.decision|tool.call|approval.decide|ledger.append|chain.verify" }', 0, 20, 24, 'Slowest first. Each task is one trace.'),
    logs('Failures and unclassified events', `${ENGINE} | severity="critical" or reason_code="UNCLASSIFIED"`, 0, 29)
  ], 'Is it healthy, and where is time or error spent.');

  const auditor = dash('0trust-role-auditor', '0trust Auditor and Compliance', ['auditor', 'grc'], [
    stat('Approvals granted', `sum(count_over_time(${ENGINE} | type="approval.granted" [$__range]))`, 0, 0, { description: 'Counts only. The signed ledger is the evidence of record.' }),
    stat('Approval replays and edits blocked', `sum(count_over_time(${ENGINE} | reason_code=~"APPROVAL_CONSUMED|APPROVAL_ARGS_MISMATCH|SUMMARY_ARGS_MISMATCH" [$__range]))`, 6, 0),
    stat('Segregation of duties denials', `sum(count_over_time(${ENGINE} | reason_code="SOD_VIOLATION" [$__range]))`, 12, 0),
    stat('Tamper or evidence gap findings', `sum(count_over_time(${ENGINE} | reason_code=~"LEDGER_TAMPER_DETECTED|EVIDENCE_GAP" [$__range]))`, 18, 0, { color: 'red', thresholds: [{ color: 'green', value: null }, { color: 'red', value: 1 }], description: 'Raised by the auditor verify and reconcile actions.' }),
    series('Control test results (verify, sample, export, reconcile)', `sum by (action, outcome) (count_over_time(${ENGINE} | type="control.test" [$__auto]))`, 0, 4, 12, 'Chain verification and reconciliation outcomes over time.', '{{action}} {{outcome}}'),
    series('Policy changes and kill switch', `sum by (type) (count_over_time(${ENGINE} | type=~"policy.changed|revocation.set" [$__auto]))`, 12, 4, 12, 'Change history of controls. Before and after hashes are in the ledger.', '{{type}}'),
    logs('Approval decisions (who, what, outcome)', `${ENGINE} | type=~"approval.granted|approval.rejected|approval.requested" | line_format "{{.at}} {{.type}} actor={{.actor_user}} action={{.action}} outcome={{.outcome}} ledger_seq={{.ledger_seq}} args={{.args_digest}}"`, 0, 12, 24, 'Pseudonymous actors and argument hashes only. Verify against the ledger export pack.'),
    logs('Insider actions and out-of-band changes', `${ENGINE} | type=~"insider.action|target.payment"`, 0, 21, 24, 'Actions that bypass the ledger writer. Each should appear as a finding.')
  ], 'Control operation and evidence status. Evidence itself lives in the signed ledger and the retention-locked bucket.');

  const finops = dash('0trust-role-finops', '0trust FinOps', ['finops'], [
    stat('Tasks run (period)', `sum(count_over_time(${ENGINE} | type="token.exchanged" [$__range]))`, 0, 0, { description: 'Proxy: one hardened token exchange per task step.' }),
    stat('Ledger rows written (period)', `sum(count_over_time(${ENGINE} | ledger_written="true" [$__range]))`, 6, 0, { description: 'Each row is one Cloud KMS sign (plus one per approval, token and batch).' }),
    stat('Telemetry log volume (bytes)', `sum(bytes_over_time({service_name=~"0trust-.*|zerotrust-lab-.*|agent-federated-identity"} [$__range]))`, 12, 0, { description: 'Against the Grafana Cloud free tier log allowance.' }),
    stat('Events per task step', `sum(count_over_time(${ENGINE} [$__range])) / clamp_min(sum(count_over_time(${ENGINE} | type="token.exchanged" [$__range])), 1)`, 18, 0),
    series('Decisions per hour (activity driving cost)', `sum(count_over_time(${ENGINE} [1h]))`, 0, 4, 12, undefined, 'decisions'),
    series('KMS sign volume proxy (ledger rows per hour)', `sum(count_over_time(${ENGINE} | ledger_written="true" [1h]))`, 12, 4, 12, 'Cost per task and billing data arrive with Phase 4 (billing export to BigQuery).', 'ledger rows'),
    series('Log volume by service', `sum by (service_name) (bytes_over_time({service_name=~"0trust-.*|zerotrust-lab-.*|agent-federated-identity"} [$__auto]))`, 0, 12, 24, undefined, '{{service_name}}')
  ], 'Activity and volume now. Cost per task and budget burn join in Phase 4.');

  const exec = dash('0trust-role-executive', '0trust Executive one-pager', ['executive'], [
    stat('Decisions (period)', `sum(count_over_time(${ENGINE} [$__range]))`, 0, 0, { description: 'Every authorize, approve and execute decision across the agent journeys.' }),
    stat('Denied (period)', `sum(count_over_time(${ENGINE} | decision="deny" [$__range]))`, 6, 0, { color: 'orange', thresholds: [{ color: 'green', value: null }, { color: 'orange', value: 1 }], description: 'Unsafe actions stopped by policy, scope or separation of duties.' }),
    stat('Critical events (period)', `sum(count_over_time(${ENGINE} | severity="critical" [$__range]))`, 12, 0, { color: 'red', thresholds: [{ color: 'green', value: null }, { color: 'red', value: 1 }], description: 'Anything above 0 needs a person.' }),
    stat('Evidence rows signed (period)', `sum(count_over_time(${ENGINE} | ledger_written="true" [$__range]))`, 18, 0, { description: 'Rows written to the KMS-signed ledger. The ledger, not Grafana, is the audit evidence.' }),
    series('Decisions per hour', `sum(count_over_time(${ENGINE} [1h]))`, 0, 4, 12, undefined, 'decisions'),
    series('Allow vs deny', `sum by (decision) (count_over_time(${ENGINE} [$__auto]))`, 12, 4, 12, undefined, '{{decision}}'),
    series('Sign-in failures', `sum by (source) (count_over_time(${SIGNIN} |= "edge.signin" | json | outcome="failure" [$__auto]))`, 0, 12, 12, 'Cloudflare Access and Okta.', '{{source}}'),
    series('Decisions by workbench', `sum by (lab) (count_over_time({service_name=~"0trust-.*|zerotrust-lab-.*|agent-federated-identity"} |= "afi.event/v1" | json [$__auto]))`, 12, 12, 12, 'Each workbench writes the same event schema.', '{{lab}}')
  ], 'One page for leadership. Cost per task and budget burn: BigQuery views telemetry.exec_kpis and the FinOps dashboard.');

  return [exec, security, sre, auditor, finops];
}

/** Grafana-managed alert rules (Loki queries). Evaluated every minute over a 10 minute window. */
export function buildAlertRules(folderUid) {
  const rule = (uid, title, expr, { threshold = 0, severity = 'critical', summary, runbook, noData = 'OK', forDur = '0m' }) => ({
    uid, title, folderUID: folderUid, ruleGroup: '0trust-telemetry', orgID: 1, for: forDur, noDataState: noData, execErrState: 'Error',
    condition: 'C', labels: { severity, source: 'telemetry-j09' }, annotations: { summary, ...(runbook ? { runbook_url: runbook } : {}) },
    data: [
      { refId: 'A', relativeTimeRange: { from: 600, to: 0 }, datasourceUid: LOKI.uid, model: { refId: 'A', expr, queryType: 'instant', intervalMs: 1000, maxDataPoints: 43200 } },
      { refId: 'B', datasourceUid: '__expr__', model: { refId: 'B', type: 'reduce', expression: 'A', reducer: 'last', settings: { mode: 'replaceNN', replaceWithValue: 0 } } },
      { refId: 'C', datasourceUid: '__expr__', model: { refId: 'C', type: 'threshold', expression: 'B', conditions: [{ evaluator: { type: 'gt', params: [threshold] } }] } }
    ]
  });
  return [
    rule('0trust-alert-ledger-append-failed', 'Ledger append failed (evidence gap)', `sum(count_over_time(${ENGINE} | type="ledger.append_failed" [10m]))`, { summary: 'A ledger write failed and the demo continued (fail open). Check Cloud KMS and the Workbench 5 logs.' }),
    rule('0trust-alert-e2e-outside-ci', 'E2E service token used outside CI', `sum(count_over_time(${ROUTER} | event="e2e.bypass" | severity="critical" [10m]))`, { summary: 'The E2E Access service token skipped the lease without a CI run id. Treat as an incident and rotate the token.', runbook: 'https://github.com/c2pig/0trust.dev/blob/main/docs/ARCHITECTURE.md#edge-security-signals-and-sign-in-feed-j09-phase-1b' }),
    rule('0trust-alert-turnstile-errors', 'Turnstile lease failures or errors spiking', `sum(count_over_time(${ROUTER} | event="turnstile.lease" | outcome=~"fail|error" [10m]))`, { threshold: 20, severity: 'warning', summary: 'More than 20 Turnstile failures or errors in 10 minutes: bot pressure or a broken challenge.' }),
    rule('0trust-alert-signin-poller-silent', 'Sign-in poller has not reported', `sum(count_over_time(${SIGNIN} |= "edge.signin_poller.run" [45m]))`, { threshold: 0, severity: 'warning', noData: 'Alerting', summary: 'No poller run in 45 minutes. The GitHub schedule may be disabled or failing.' })
  ].map((r) => (r.uid === '0trust-alert-signin-poller-silent'
    // "No runs" must alert: invert to fire when the count is zero (lt 1) and treat no data as alerting.
    ? { ...r, data: [{ ...r.data[0], relativeTimeRange: { from: 2700, to: 0 } }, r.data[1], { ...r.data[2], model: { ...r.data[2].model, conditions: [{ evaluator: { type: 'lt', params: [1] } }] } }] }
    : r));
}
