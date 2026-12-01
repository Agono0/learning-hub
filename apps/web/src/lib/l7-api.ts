/**
 * Browser client for the lane L7 routes (automations, webhooks, API keys). One small
 * wrapper so the panels share error handling: a non-2xx answer throws `L7Error` carrying the
 * server's stable `detail.code`, which the panels show as a calm message, never raw text.
 */
const WORKSPACE_ID = 'local'
const ACTOR_ID = 'local'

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

async function call<T>(path: string, method = 'GET', body?: Record<string, unknown>): Promise<T> {
  const res = await fetch(`/api/${path}`, {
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

const ws = `workspaceId=${WORKSPACE_ID}`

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
  path: string,
  init: RequestInit | undefined,
  fallback: string,
): Promise<number> {
  const res = await fetch(`/api/${path}`, init)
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
  messages: () =>
    call<{ messages: MessageView[] }>(`automation-messages?ownerId=${ACTOR_ID}`).then(
      (r) => r.messages,
    ),
  dismissMessage: (id: string) =>
    call<{ dismissed: boolean }>('automation-messages', 'POST', { id, ownerId: ACTOR_ID }),
  dateSources: () =>
    call<{ sources: DateSourceView[] }>(`automations/date-sources?${ws}`).then((r) => r.sources),
  upcoming: (id: string) => call<UpcomingView>(`automations/${id}/upcoming?${ws}`),
  bundles: (w: string, a: string) =>
    call<{ bundles: BundleView[] }>(`admin/export-bundles?${bq(w, a)}`).then((r) => r.bundles),
  createBundle: (w: string, a: string) =>
    call<{ bundle: BundleView }>('admin/export-bundles', 'POST', { workspaceId: w, actorId: a }),
  pinBundle: (w: string, a: string, id: string, pinned: boolean) =>
    call<{ bundle: BundleView }>(`admin/export-bundles/${encodeURIComponent(id)}`, 'PATCH', {
      workspaceId: w,
      actorId: a,
      pinned,
    }),
  downloadBundle: (w: string, a: string, id: string) =>
    download(
      `admin/export-bundles/${encodeURIComponent(id)}/download?${bq(w, a)}`,
      undefined,
      'export.zip',
    ),
  exportSchedule: (w: string, a: string) =>
    call<{ schedule: ExportScheduleView | null; runs: ScheduleRunView[] }>(
      `admin/export-schedule?${bq(w, a)}`,
    ),
  setExportSchedule: (w: string, a: string, spec: ScheduleSpecInput) =>
    call<{ schedule: ExportScheduleView }>('admin/export-schedule', 'PUT', {
      workspaceId: w,
      actorId: a,
      ...spec,
    }),
  clearExportSchedule: (w: string, a: string) =>
    call<{ cleared: boolean }>(`admin/export-schedule?${bq(w, a)}`, 'DELETE'),
  automationIndex: () =>
    call<{ rules: IndexRuleView[] }>(`automation-index?${ws}`).then((r) => r.rules),
  notices: () =>
    call<{ notices: NoticeView[] }>(`automation-notices?ownerId=${ACTOR_ID}`).then(
      (r) => r.notices,
    ),
  dismissNotice: (id: string) =>
    call<{ dismissed: boolean }>('automation-notices', 'POST', { id, ownerId: ACTOR_ID }),
  exportContext: () =>
    call<{ workspaces: ExportContext[] }>('admin/export-context').then((r) => r.workspaces),
  auditExports: (workspaceId: string) =>
    call<{ exports: AuditExportRow[] }>(
      `admin/audit-export?workspaceId=${encodeURIComponent(workspaceId)}`,
    ).then((r) => r.exports),
  downloadRoster: (workspaceId: string, actorId: string) =>
    download(
      `admin/members-export?workspaceId=${encodeURIComponent(workspaceId)}&actorId=${encodeURIComponent(actorId)}`,
      undefined,
      'members.csv',
    ),
  downloadAudit: (body: {
    workspaceId: string
    actorId: string
    from: string
    to: string
    utcOffsetMinutes: number
    password?: string
  }) =>
    download(
      'admin/audit-export',
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      },
      'audit.csv',
    ),
  rules: () => call<{ rules: RuleView[] }>(`automations?${ws}`).then((r) => r.rules),
  createRule: (rule: unknown) =>
    call<{ rule: RuleView }>('automations', 'POST', {
      workspaceId: WORKSPACE_ID,
      actorId: ACTOR_ID,
      rule,
    }),
  setRuleEnabled: (id: string, enabled: boolean) =>
    call<{ rule: RuleView }>(`automations/${id}/enable`, 'POST', {
      workspaceId: WORKSPACE_ID,
      enabled,
    }),
  deleteRule: (id: string) => call<unknown>(`automations/${id}?${ws}`, 'DELETE'),
  backfillPreview: (id: string) => call<BackfillPreviewView>(`automations/${id}/backfill?${ws}`),
  backfill: (id: string) =>
    call<BackfillSummaryView>(`automations/${id}/backfill`, 'POST', { workspaceId: WORKSPACE_ID }),
  runs: (id: string) =>
    call<{ runs: RunView[] }>(`automations/${id}/runs?${ws}&limit=10`).then((r) => r.runs),
  templates: () =>
    call<{ templates: RuleTemplateView[] }>('automations/templates').then((r) => r.templates),
  createFromTemplate: (templateId: string, fills: Record<string, string>) =>
    call<{ rule: RuleView }>('automations/from-template', 'POST', {
      workspaceId: WORKSPACE_ID,
      actorId: ACTOR_ID,
      templateId,
      fills,
    }),
  dryRun: (rule: unknown, data: Record<string, unknown>) =>
    call<DryRunView>('automations/dry-run', 'POST', { rule, sample: { sourceId: 'sample', data } }),
  catalog: () => call<{ events: string[] }>('webhooks/catalog').then((r) => r.events),
  endpoints: () => call<{ endpoints: EndpointView[] }>(`webhooks?${ws}`).then((r) => r.endpoints),
  createEndpoint: (url: string, events: string[]) =>
    call<{ endpoint: EndpointView; secret: string }>('webhooks', 'POST', {
      workspaceId: WORKSPACE_ID,
      url,
      events,
    }),
  patchEndpoint: (id: string, patch: Record<string, unknown>) =>
    call<{ endpoint: EndpointView }>(`webhooks/${id}`, 'PATCH', {
      workspaceId: WORKSPACE_ID,
      ...patch,
    }),
  rotateEndpoint: (id: string) =>
    call<{ endpoint: EndpointView; secret: string }>(`webhooks/${id}/rotate`, 'POST', {
      workspaceId: WORKSPACE_ID,
    }),
  deleteEndpoint: (id: string) => call<unknown>(`webhooks/${id}?${ws}`, 'DELETE'),
  deliveries: (id: string) =>
    call<{ deliveries: DeliveryView[] }>(`webhooks/${id}/deliveries?${ws}&limit=10`).then(
      (r) => r.deliveries,
    ),
  keys: () => call<{ keys: KeyView[] }>(`api-keys?${ws}`).then((r) => r.keys),
  scopes: () => call<{ scopes: ScopeView[] }>('api-keys/scopes').then((r) => r.scopes),
  createKey: (label: string, scopes: string[]) =>
    call<{ key: KeyView; value: string }>('api-keys', 'POST', {
      workspaceId: WORKSPACE_ID,
      actorId: ACTOR_ID,
      label,
      scopes,
    }),
  rotateKey: (id: string) =>
    call<{ key: KeyView; value: string }>(`api-keys/${id}`, 'POST', {
      workspaceId: WORKSPACE_ID,
      actorId: ACTOR_ID,
    }),
  revokeKey: (id: string) => call<unknown>(`api-keys/${id}?${ws}`, 'DELETE'),
}
