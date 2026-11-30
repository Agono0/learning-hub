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
export interface RunView {
  id: string
  status: string
  startedAt: number
  error: string | null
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
  dateSources: () =>
    call<{ sources: DateSourceView[] }>(`automations/date-sources?${ws}`).then((r) => r.sources),
  upcoming: (id: string) => call<UpcomingView>(`automations/${id}/upcoming?${ws}`),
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
  runs: (id: string) =>
    call<{ runs: RunView[] }>(`automations/${id}/runs?${ws}&limit=10`).then((r) => r.runs),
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
