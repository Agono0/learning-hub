/**
 * Browser client for the lane L7 routes (automations, webhooks, API keys). One small
 * wrapper so the panels share error handling: a non-2xx answer throws `L7Error` carrying the
 * server's stable `detail.code`, which the panels show as a calm message, never raw text.
 *
 * Every call takes the workspace it acts on. This file used to hold a module constant
 * `WORKSPACE_ID = 'local'`, which meant every panel behind it read and wrote that one workspace
 * whatever workspace the reader was actually in - silently, because the routes answer happily for
 * any id they are given. The id is a parameter now, and the owner is the session's principal, so
 * there is nothing here left to hardcode.
 */

export class L7Error extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly code?: string,
  ) {
    super(message)
    this.name = 'L7Error'
  }
}

/**
 * The workspace goes on every request that has one.
 *
 * `null` is for the few routes that are not workspace-scoped and are called before a workspace is
 * known (the export context, which is how the caller discovers workspaces at all). Everything else
 * passes a real id; a caller that has none has a bug, not a default.
 */
function withWorkspace(path: string, workspaceId: string | null): string {
  if (!workspaceId) return `/api/${path}`
  const [head, query = ''] = path.split('?')
  const params = new URLSearchParams(query)
  params.set('workspaceId', workspaceId)
  return `/api/${head}?${params.toString()}`
}

async function call<T>(
  workspaceId: string | null,
  path: string,
  method = 'GET',
  body?: Record<string, unknown>,
): Promise<T> {
  const res = await fetch(withWorkspace(path, workspaceId), {
    method,
    headers: body ? { 'content-type': 'application/json' } : {},
    body: body ? JSON.stringify(body) : undefined,
  })
  const json = (await res.json().catch(() => ({}))) as {
    error?: string
    detail?: { code?: string }
  } & T
  if (!res.ok) throw new L7Error(res.status, json.error ?? 'Request failed', json.detail?.code)
  return json
}

export interface RuleView {
  id: string
  name: string
  enabled: boolean
  pausedReason: string | null
  triggerKind: string
  triggerEvent: string
  conditions: { path: string; operator: string; value?: unknown }[]
  actions: { type: string; params: Record<string, unknown> }[]
}
export interface TemplatePlaceholderView {
  key: string
  kind: 'id' | 'string' | 'number' | 'timezone'
  required: boolean
  labelKey: string
  hintKey: string
  min?: number
  max?: number
  default?: string
}
export interface RuleTemplateView {
  id: string
  version: number
  nameKey: string
  descriptionKey: string
  writesPerEvent: boolean
  placeholders: TemplatePlaceholderView[]
  sample: Record<string, unknown>
}
/** One action's line in a run log: what ran, how it ended, and what it made. */
export interface RunStepView {
  index: number
  type: string
  outcome: 'ok' | 'failed' | 'not-run'
  message?: string
  output?: Record<string, unknown>
}
export interface RunView {
  id: string
  status: string
  /** 'live' for a triggered run, 'backfill' for a one-time history run (ARH-001 rule 3). */
  kind: string
  startedAt: number
  error: string | null
  steps?: RunStepView[]
}
export interface BackfillPreviewView {
  eligible: boolean
  matched?: number
  runnable?: number
  duplicates?: number
  remaining?: number
  sample?: { sourceId: string; actions: { type: string; params: Record<string, unknown> }[] } | null
}
export interface BackfillSummaryView {
  matched: number
  ran: number
  duplicates: number
  remaining: number
  failed: number
}
export interface EndpointView {
  id: string
  url: string
  events: string[]
  enabled: boolean
  rotating: boolean
  disabledAt: number | null
  lastDeliveryAt: number | null
  lastFailureReason: string | null
}
export interface DeliveryView {
  id: string
  attempt: number
  status: string
  responseStatus: number | null
  createdAt: number
}
export interface KeyView {
  id: string
  label: string
  prefix: string
  scopes: string[]
  lastUsedAt: number | null
  revokedAt: number | null
}
export interface ScopeView {
  scope: string
  descriptionKey: string
  description: string
}
export interface DryRunView {
  wouldRun: boolean
  reason?: string
  unresolved: string[]
}

export interface ExportContext {
  id: string
  name: string
  members: { id: string; displayName: string; role: string }[]
}

export interface AuditExportRow {
  at: string
  actor: string
  range: { from: string; to: string; rows: number } | null
}

export interface BundleView {
  id: string
  kind: 'manual' | 'scheduled'
  createdAt: number
  expiresAt: number
  expiredAt: number | null
  pinned: boolean
  sizeBytes: number
  available: boolean
}

export interface ExportScheduleView {
  cadence: 'weekly' | 'monthly'
  weekday: number | null
  dayOfMonth: number | null
  hour: number
  timeZone: string
  enabled: boolean
  pausedReason: string | null
  nextRunAt: number | null
}

export interface ScheduleRunView {
  id: string
  slotAt: number
  ranAt: number
  status: 'ok' | 'failed'
  attempts: number
  reasonClass: string | null
}

export interface ScheduleSpecInput {
  cadence: 'weekly' | 'monthly'
  weekday?: number
  dayOfMonth?: number
  hour: number
  timeZone: string
}

/** Hand a finished file to the browser as a download, then drop the temporary link. */
function saveBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

/** File name from a Content-Disposition header, with a fallback for a missing one. */
function nameFrom(res: Response, fallback: string): string {
  return /filename="([^"]+)"/.exec(res.headers.get('content-disposition') ?? '')?.[1] ?? fallback
}

/** Fetch a file route and save it; a non-2xx answer throws L7Error with the stable code. */
async function download(
  workspaceId: string | null,
  path: string,
  init: RequestInit | undefined,
  fallback: string,
): Promise<number> {
  const res = await fetch(withWorkspace(path, workspaceId), init)
  if (!res.ok) {
    const json = (await res.json().catch(() => ({}))) as {
      error?: string
      detail?: { code?: string }
    }
    throw new L7Error(res.status, json.error ?? 'Request failed', json.detail?.code)
  }
  saveBlob(await res.blob(), nameFrom(res, fallback))
  return Number(res.headers.get('x-row-count') ?? 0)
}

export interface IndexRuleView {
  id: string
  name: string
  enabled: boolean
  pausedReason: string | null
  state: 'failing' | 'paused' | 'disabled' | 'active'
  flags: ('no_runs_yet' | 'destination_gone')[]
  consecutiveFailures: number
  runCount: number
  lastRunAt: number | null
  lastRunStatus: string | null
  triggerKind: string
  triggerEvent: string
  missedTriggers: number
  noticeOpen: boolean
}

export interface NoticeView {
  id: string
  ruleId: string
  kind: 'failing' | 'paused'
  errorClass: string
  actionType: string
  failures: number
  createdAt: number
}

export interface MessageView {
  id: string
  ruleId: string
  title: string
  body: string
  createdAt: number
}

const bq = (w: string, a: string) =>
  `workspaceId=${encodeURIComponent(w)}&actorId=${encodeURIComponent(a)}`

export interface DateSourceView {
  id: string
  title: string
  zone: string
  fields: { id: string; label: string }[]
}
export interface UpcomingView {
  zone: string | null
  fires: { rowId: string; day: string; at: number }[]
}

export const l7 = {
  messages: (workspaceId: string) =>
    call<{ messages: MessageView[] }>(workspaceId, 'automation-messages').then((r) => r.messages),
  dismissMessage: (workspaceId: string, id: string) =>
    call<{ dismissed: boolean }>(workspaceId, 'automation-messages', 'POST', { id }),
  dateSources: (workspaceId: string) =>
    call<{ sources: DateSourceView[] }>(workspaceId, 'automations/date-sources').then(
      (r) => r.sources,
    ),
  upcoming: (workspaceId: string, id: string) =>
    call<UpcomingView>(workspaceId, `automations/${id}/upcoming`),
  bundles: (w: string, a: string) =>
    call<{ bundles: BundleView[] }>(w, `admin/export-bundles?${bq(w, a)}`).then((r) => r.bundles),
  createBundle: (w: string, a: string) =>
    call<{ bundle: BundleView }>(w, 'admin/export-bundles', 'POST', { workspaceId: w, actorId: a }),
  pinBundle: (w: string, a: string, id: string, pinned: boolean) =>
    call<{ bundle: BundleView }>(w, `admin/export-bundles/${encodeURIComponent(id)}`, 'PATCH', {
      workspaceId: w,
      actorId: a,
      pinned,
    }),
  downloadBundle: (w: string, a: string, id: string) =>
    download(
      w,
      `admin/export-bundles/${encodeURIComponent(id)}/download?${bq(w, a)}`,
      undefined,
      'export.zip',
    ),
  exportSchedule: (w: string, a: string) =>
    call<{ schedule: ExportScheduleView | null; runs: ScheduleRunView[] }>(
      w,
      `admin/export-schedule?${bq(w, a)}`,
    ),
  setExportSchedule: (w: string, a: string, spec: ScheduleSpecInput) =>
    call<{ schedule: ExportScheduleView }>(w, 'admin/export-schedule', 'PUT', {
      workspaceId: w,
      actorId: a,
      ...spec,
    }),
  clearExportSchedule: (w: string, a: string) =>
    call<{ cleared: boolean }>(w, `admin/export-schedule?${bq(w, a)}`, 'DELETE'),
  automationIndex: (workspaceId: string) =>
    call<{ rules: IndexRuleView[] }>(workspaceId, 'automation-index').then((r) => r.rules),
  notices: (workspaceId: string) =>
    call<{ notices: NoticeView[] }>(workspaceId, 'automation-notices').then((r) => r.notices),
  dismissNotice: (workspaceId: string, id: string) =>
    call<{ dismissed: boolean }>(workspaceId, 'automation-notices', 'POST', { id }),
  // Not workspace-scoped: this is how a panel finds out which workspaces exist.
  exportContext: () =>
    call<{ workspaces: ExportContext[] }>(null, 'admin/export-context').then((r) => r.workspaces),
  auditExports: (workspaceId: string) =>
    call<{ exports: AuditExportRow[] }>(workspaceId, 'admin/audit-export').then((r) => r.exports),
  downloadRoster: (workspaceId: string, actorId: string) =>
    download(
      workspaceId,
      `admin/members-export?actorId=${encodeURIComponent(actorId)}`,
      undefined,
      'members.csv',
    ),
  downloadAudit: (
    workspaceId: string,
    body: {
      workspaceId: string
      actorId: string
      from: string
      to: string
      utcOffsetMinutes: number
      password?: string
    },
  ) =>
    download(
      workspaceId,
      'admin/audit-export',
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      },
      'audit.csv',
    ),
  rules: (workspaceId: string) =>
    call<{ rules: RuleView[] }>(workspaceId, 'automations').then((r) => r.rules),
  createRule: (workspaceId: string, rule: unknown) =>
    call<{ rule: RuleView }>(workspaceId, 'automations', 'POST', { workspaceId, rule }),
  setRuleEnabled: (workspaceId: string, id: string, enabled: boolean) =>
    call<{ rule: RuleView }>(workspaceId, `automations/${id}/enable`, 'POST', {
      workspaceId,
      enabled,
    }),
  deleteRule: (workspaceId: string, id: string) =>
    call<unknown>(workspaceId, `automations/${id}`, 'DELETE'),
  backfillPreview: (workspaceId: string, id: string) =>
    call<BackfillPreviewView>(workspaceId, `automations/${id}/backfill`),
  backfill: (workspaceId: string, id: string) =>
    call<BackfillSummaryView>(workspaceId, `automations/${id}/backfill`, 'POST', { workspaceId }),
  runs: (workspaceId: string, id: string) =>
    call<{ runs: RunView[] }>(workspaceId, `automations/${id}/runs?limit=10`).then((r) => r.runs),
  templates: (workspaceId: string) =>
    call<{ templates: RuleTemplateView[] }>(workspaceId, 'automations/templates').then(
      (r) => r.templates,
    ),
  createFromTemplate: (workspaceId: string, templateId: string, fills: Record<string, string>) =>
    call<{ rule: RuleView }>(workspaceId, 'automations/from-template', 'POST', {
      workspaceId,
      templateId,
      fills,
    }),
  dryRun: (workspaceId: string, rule: unknown, data: Record<string, unknown>) =>
    call<DryRunView>(workspaceId, 'automations/dry-run', 'POST', {
      rule,
      sample: { sourceId: 'sample', data },
    }),
  catalog: (workspaceId: string) =>
    call<{ events: string[] }>(workspaceId, 'webhooks/catalog').then((r) => r.events),
  endpoints: (workspaceId: string) =>
    call<{ endpoints: EndpointView[] }>(workspaceId, 'webhooks').then((r) => r.endpoints),
  createEndpoint: (workspaceId: string, url: string, events: string[]) =>
    call<{ endpoint: EndpointView; secret: string }>(workspaceId, 'webhooks', 'POST', {
      workspaceId,
      url,
      events,
    }),
  patchEndpoint: (workspaceId: string, id: string, patch: Record<string, unknown>) =>
    call<{ endpoint: EndpointView }>(workspaceId, `webhooks/${id}`, 'PATCH', {
      workspaceId,
      ...patch,
    }),
  rotateEndpoint: (workspaceId: string, id: string) =>
    call<{ endpoint: EndpointView; secret: string }>(workspaceId, `webhooks/${id}/rotate`, 'POST', {
      workspaceId,
    }),
  deleteEndpoint: (workspaceId: string, id: string) =>
    call<unknown>(workspaceId, `webhooks/${id}`, 'DELETE'),
  deliveries: (workspaceId: string, id: string) =>
    call<{ deliveries: DeliveryView[] }>(workspaceId, `webhooks/${id}/deliveries?limit=10`).then(
      (r) => r.deliveries,
    ),
  keys: (workspaceId: string) =>
    call<{ keys: KeyView[] }>(workspaceId, 'api-keys').then((r) => r.keys),
  scopes: (workspaceId: string) =>
    call<{ scopes: ScopeView[] }>(workspaceId, 'api-keys/scopes').then((r) => r.scopes),
  createKey: (workspaceId: string, label: string, scopes: string[]) =>
    call<{ key: KeyView; value: string }>(workspaceId, 'api-keys', 'POST', {
      workspaceId,
      label,
      scopes,
    }),
  rotateKey: (workspaceId: string, id: string) =>
    call<{ key: KeyView; value: string }>(workspaceId, `api-keys/${id}`, 'POST', { workspaceId }),
  revokeKey: (workspaceId: string, id: string) =>
    call<unknown>(workspaceId, `api-keys/${id}`, 'DELETE'),
}
