import { apiGet, apiSend } from './transport'
export async function databaseRequest<T>(
  path: string,
  workspaceId: string,
  method: 'GET' | 'POST' | 'PATCH' | 'DELETE' = 'GET',
  body?: unknown,
): Promise<T> {
  const url = new URL(`/api/${path}`, 'http://localhost')
  url.searchParams.set('workspaceId', workspaceId)
  return method === 'GET'
    ? apiGet<T>(url.pathname + url.search)
    : apiSend<T>(url.pathname + url.search, method, body)
}

export async function queryDatabaseDraft(
  databaseId: string,
  workspaceId: string,
  viewId: string,
  config: import('@learning-hub/core/databases/index').ViewConfig,
  options: { offset?: number; limit?: number; search?: string; locale?: 'en' | 'ar' } = {},
) {
  return databaseRequest<import('@learning-hub/core/databases/index').QueryResult>(
    `databases/${databaseId}/query`,
    workspaceId,
    'POST',
    { viewId, config, ...options },
  )
}

/** The rows that point at a row through one relation property (DBS-120 rule 4). */
export function relationSources(
  databaseId: string,
  workspaceId: string,
  propertyId: string,
  targetRowId: string,
) {
  const query = new URLSearchParams({ workspaceId, propertyId, targetRowId })
  return apiGet<{ sources: string[] }>(`/api/databases/${databaseId}/relations?${query}`)
}

/**
 * Point a dangling reference at a live row, or drop it (DBS-120 rule 6).
 *
 * The route refuses a replacement that is not a live row of the target database, so a repair can
 * never create the next dangling reference.
 */
export function repairDanglingRelation(
  databaseId: string,
  workspaceId: string,
  input: { propertyId: string; rowId: string; danglingId: string; replacement: string | null },
) {
  const query = new URLSearchParams({ workspaceId })
  return apiSend<{ value: string[] }>(
    `/api/databases/${databaseId}/relations?${query}`,
    'POST',
    input,
  )
}

/** The live rows a relation property can point at, by title (DBS-120 rule 5). */
export function relationChoices(
  databaseId: string,
  workspaceId: string,
  limit = 200,
) {
  const query = new URLSearchParams({ workspaceId, limit: String(limit) })
  return apiGet<{ rows?: { id: string; title?: string }[] }>(
    `/api/databases/${databaseId}/query?${query}`,
  )
}

/** Omit storage metadata when sending a view through the strict update contract. */
export function databaseViewPayload(
  view: import('@learning-hub/core/databases/index').DatabaseView,
) {
  const { id, name, layout, position, config } = view
  return { id, name, layout, position, config }
}

export function transferDatabase(
  id: string,
  scope: string,
  input: import('@learning-hub/core/databases/csv-import').DatabaseImportInput,
  fingerprint?: string,
) {
  return databaseRequest<{
    committed: boolean
    plan: import('@learning-hub/core/databases/csv-import').DatabaseImportPlan
    /** Set when committed: the import run that Undo refers to (DBS-314). */
    runId?: string
  }>(`databases/${id}/import`, scope, 'POST', { ...input, fingerprint })
}
export async function downloadDatabase(
  id: string,
  scope: string,
  viewId: string,
  format: 'csv' | 'markdown' | 'json',
  locale: string,
  rowIds?: string[],
) {
  const { apiDownload } = await import('./transport')
  const query = new URLSearchParams({
    workspaceId: scope,
    viewId,
    format,
    locale: locale.startsWith('ar') ? 'ar' : 'en',
  })
  for (const id of rowIds ?? []) query.append('rowId', id)
  return apiDownload(
    `/api/databases/${id}/export?${query}`,
    `database.${format === 'csv' ? 'csv' : format === 'json' ? 'json' : 'md'}`,
  )
}

export interface BulkResponse {
  committed: boolean
  plan: import('@learning-hub/core/databases/bulk-rows').BulkRowsPlan
  undoToken: string | null
}
export function bulkDatabase(
  id: string,
  scope: string,
  input: import('@learning-hub/core/databases/bulk-rows').BulkRowsInput | { undoToken: string },
  fingerprint?: string,
) {
  return databaseRequest<BulkResponse>(`databases/${id}/bulk`, scope, 'POST', {
    ...input,
    ...('undoToken' in input ? {} : { fingerprint }),
  })
}

export function queryDatabaseCalendar(
  id: string,
  workspaceId: string,
  viewId: string,
  config: import('@learning-hub/core/databases/index').ViewConfig,
  window: import('@learning-hub/core/databases/calendar').CalendarWindow,
) {
  return databaseRequest<import('@learning-hub/core/databases/calendar').CalendarResult>(
    `databases/${id}/calendar`,
    workspaceId,
    'POST',
    { viewId, config, ...window },
  )
}

export function queryDatabaseTimeline(
  id: string,
  workspaceId: string,
  viewId: string,
  config: import('@learning-hub/core/databases/index').ViewConfig,
  window: import('@learning-hub/core/databases/timeline').TimelineWindow,
) {
  return databaseRequest<import('@learning-hub/core/databases/timeline').TimelineResult>(
    `databases/${id}/timeline`,
    workspaceId,
    'POST',
    { viewId, config, ...window },
  )
}

export function queryDatabaseChart(
  id: string,
  workspaceId: string,
  viewId: string,
  config: import('@learning-hub/core/databases/index').ViewConfig,
  window: import('@learning-hub/core/databases/chart').ChartWindow,
) {
  return databaseRequest<import('@learning-hub/core/databases/chart').ChartResult>(
    `databases/${id}/chart`,
    workspaceId,
    'POST',
    { viewId, config, ...window },
  )
}

export interface ImportRunSummary {
  id: string
  source: 'csv' | 'json' | 'trello' | 'markdown'
  createdDatabase: boolean
  rows: number
  createdAt: number
  rolledBackAt: number | null
  status: 'available' | 'rolled_back' | 'expired'
}
export interface ExportAuditEntry {
  id: string
  format: 'csv' | 'markdown' | 'json'
  rowCount: number
  createdAt: number
}
export const listImportRuns = (id: string, scope: string) =>
  databaseRequest<{ runs: ImportRunSummary[] }>(`databases/${id}/import/rollback`, scope)
export const listExportAudit = (id: string, scope: string) =>
  databaseRequest<{ exports: ExportAuditEntry[] }>(`databases/${id}/export-audit`, scope)

/** Undo one import. Resolves `{ editedRowIds }` when imported rows were edited and `skipEdited` was not set. */
export async function undoImportRun(
  id: string,
  scope: string,
  runId: string,
  skipEdited = false,
): Promise<{ removedRows: number; keptEditedRowIds: string[] } | { editedRowIds: string[] }> {
  const { HubApiError } = await import('./transport')
  try {
    return await databaseRequest(`databases/${id}/import/rollback`, scope, 'POST', {
      runId,
      skipEdited,
    })
  } catch (e) {
    const detail = e instanceof HubApiError && e.status === 409 ? e.detail : undefined
    const ids = (detail as { editedRowIds?: unknown } | undefined)?.editedRowIds
    if (Array.isArray(ids)) return { editedRowIds: ids as string[] }
    throw e
  }
}

/** Create a NEW database from a Learning Hub JSON file or a Trello board export. */
export const importWholeDatabase = (scope: string, kind: 'json' | 'trello', source: string) =>
  databaseRequest<{ databaseId: string; rows: number; warnings: string[] }>(
    'databases/import',
    scope,
    'POST',
    { kind, source },
  )

export type GridWriteBody =
  | { op: 'paste'; text: string; rowIds: string[]; propertyIds: string[] }
  | {
      op: 'fill'
      direction: 'down' | 'right'
      rowIds: string[]
      propertyIds: string[]
      series?: boolean
    }
export interface GridWriteResult {
  committed: boolean
  undoToken: string | null
  plan: import('@learning-hub/core/databases/index').GridPlan
}
/** DBS-228: without `fingerprint` this is a dry run; with it, the plan commits. */
export const writeGrid = (
  id: string,
  scope: string,
  body: GridWriteBody & { fingerprint?: string; confirmCells?: number },
) => databaseRequest<GridWriteResult>(`databases/${id}/cells`, scope, 'POST', body)
export const undoGrid = (id: string, scope: string, undoToken: string) =>
  databaseRequest<{ committed: boolean }>(`databases/${id}/cells`, scope, 'POST', { undoToken })

/** DBS-306: one Markdown file as picked in the browser. */
export interface MarkdownFileInput {
  name: string
  text: string
}
export interface MarkdownImportPreview {
  committed: boolean
  runId?: string
  plan: {
    fingerprint: string
    rows: { file: string; title: string }[]
    issues: { file: string; reason: string; key?: string }[]
    unmappedKeys: string[]
    frontmatterPropertyId: string | null
    needsFrontmatterProperty: boolean
  }
}
/** Without `fingerprint` this previews; with the previewed one it commits. */
export const importMarkdownFiles = (
  id: string,
  scope: string,
  files: MarkdownFileInput[],
  fingerprint?: string,
) =>
  databaseRequest<MarkdownImportPreview>(`databases/${id}/import/markdown`, scope, 'POST', {
    files,
    ...(fingerprint ? { fingerprint } : {}),
  })

/** DBS-312: remembered import mappings. */
export type MappingRecallResult =
  | { status: 'none' }
  | { status: 'applied'; mapping: (string | null)[] }
  | {
      status: 'stale'
      differences: {
        index: number
        column: string
        reason: 'property_missing' | 'type_changed'
        propertyName: string | null
        expectedType: string | null
        actualType: string | null
      }[]
    }
export interface RememberedMappingSummary {
  signature: string
  columns: string[]
  mapped: number
  updatedAt: number
}
export const recallImportMapping = (id: string, scope: string, header: string[]) =>
  databaseRequest<{ recall: MappingRecallResult }>(
    `databases/${id}/import/mappings`,
    scope,
    'POST',
    {
      action: 'recall',
      header,
    },
  ).then((r) => r.recall)
export const listRememberedMappings = (id: string, scope: string) =>
  databaseRequest<{ mappings: RememberedMappingSummary[] }>(
    `databases/${id}/import/mappings`,
    scope,
  )
export const clearRememberedMappings = (id: string, scope: string, signature?: string) =>
  databaseRequest<{ removed: number }>(`databases/${id}/import/mappings`, scope, 'POST', {
    action: 'clear',
    ...(signature ? { signature } : {}),
  })
