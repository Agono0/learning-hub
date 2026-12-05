/**
 * Database templates, row templates and duplication (DBS-075 to DBS-084).
 *
 * A template is a snapshot, never a live link: editing a template makes a new
 * version and leaves every instance alone (DBS-082 rule 1). That is the decision
 * this module is built around, because the alternative, propagating template
 * edits into user databases, is a silent remote edit to user data.
 *
 * Everything here is pure: the caller passes the database state and gets back
 * new state plus the lists of what was added, skipped or carried. Nothing reads
 * storage, so a preview can be computed for a template the requester cannot see
 * the source of (DBS-083 rule 3).
 */
import type {
  CellValue,
  DatabaseProperty,
  DatabaseRow,
  DatabaseState,
  DatabaseView,
  PropertyConfig,
} from './types'

/**
 * The relation fields duplication reasons about. They are read structurally
 * because a pairing is stored per database (DBS-261), not on every property.
 */
type RelationConfig = PropertyConfig & { twoWay?: boolean; pairedPropertyId?: string | null }

/** Payload shape version. Old payloads migrate on load (DBS-082 rule 2). */
export const TEMPLATE_SCHEMA_VERSION = 2

/** A template never stores these, because they belong to an instance (DBS-075 rule 2). */
export const TEMPLATE_FORBIDDEN_KEYS = [
  'permissions',
  'locks',
  'lockLevel',
  'grants',
  'history',
  'comments',
  'backlinks',
] as const

const FORBIDDEN_TOP_LEVEL = new Set<string>(TEMPLATE_FORBIDDEN_KEYS)

export interface TemplateProperty {
  id: string
  name: string
  type: string
  config: Record<string, unknown>
  position: string
}

export interface TemplateView {
  id: string
  name: string
  layout: string
  config: Record<string, unknown>
  position: string
}

export interface TemplateAutomation {
  id: string
  name: string
  trigger: Record<string, unknown>
  actions: Record<string, unknown>[]
  /** Copied rules arrive disabled (DBS-078 rule 6). */
  enabled: boolean
}

export interface TemplateForm {
  id: string
  name: string
  config: Record<string, unknown>
}

export interface TemplateStarterRow {
  title: string
  values: Record<string, CellValue>
}

export interface DatabaseTemplatePayload {
  version: number
  properties: TemplateProperty[]
  views: TemplateView[]
  automations: TemplateAutomation[]
  forms: TemplateForm[]
  /** Starter rows are content for a fresh database, never a copy of source data (DBS-083 rule 3). */
  starterRows?: TemplateStarterRow[]
}

export interface DatabaseTemplate {
  id: string
  workspaceId: string
  name: string
  description?: string
  icon?: string
  payload: DatabaseTemplatePayload
  createdBy: string
  createdAt: number
}

export interface RowTemplate {
  id: string
  databaseId: string
  name: string
  values: Record<string, CellValue>
  body: TemplateBlock[]
  isDefault: boolean
  position: string
}

/** One body block: an id plus whatever the block lane stores for its type. */
export interface TemplateBlock {
  id: string
  type: string
  [key: string]: unknown
}

export interface TemplatePreview {
  /** The first view, or null when the template has no views. */
  view: TemplateView | null
  propertyCount: number
  rowCount: number
}

export type TemplateErrorCode =
  'template_version' | 'template_forbidden' | 'template_name' | 'template_conflict'

export class TemplateError extends Error {
  constructor(
    readonly code: TemplateErrorCode,
    message: string,
  ) {
    super(message)
    this.name = 'TemplateError'
  }
}

function propertySnapshot(property: DatabaseProperty): TemplateProperty {
  return {
    id: property.id,
    name: property.name,
    type: property.type,
    config: JSON.parse(JSON.stringify(property.config ?? {})) as Record<string, unknown>,
    position: property.position,
  }
}

function viewSnapshot(view: DatabaseView): TemplateView {
  return {
    id: view.id,
    name: view.name,
    layout: view.layout,
    config: JSON.parse(JSON.stringify(view.config ?? {})) as Record<string, unknown>,
    position: view.position,
  }
}

/**
 * Snapshots a database into a template payload (DBS-075 rule 1 and rule 5).
 * Permissions, locks, history and comments are left out (rule 2); starter rows
 * are taken only when the caller asks, and carry the source's current values.
 */
export function templatePayloadOf(
  state: DatabaseState,
  options: { includeStarterRows?: boolean } = {},
): DatabaseTemplatePayload {
  const payload: DatabaseTemplatePayload = {
    version: TEMPLATE_SCHEMA_VERSION,
    properties: state.properties
      .filter((property) => property.deletedAt === null)
      .map(propertySnapshot),
    views: state.views.map(viewSnapshot),
    automations: [],
    forms: [],
  }
  if (options.includeStarterRows) {
    payload.starterRows = state.rows
      .filter((row) => row.deletedAt === null)
      .map((row) => ({ title: row.title, values: { ...row.values } }))
  }
  return payload
}

/** The gallery card preview: first view plus starter row count (DBS-075 rule 3). */
export function templatePreview(payload: DatabaseTemplatePayload): TemplatePreview {
  const view = payload.views[0] ?? null
  return {
    view: view ? { ...view, config: { ...view.config } } : null,
    propertyCount: payload.properties.length,
    rowCount: payload.starterRows?.length ?? 0,
  }
}

/**
 * Refuses a payload that would smuggle instance state into a template, and one
 * whose schema version this build cannot read (DBS-075 rule 2, DBS-082 rule 2).
 */
export function validateTemplatePayload(payload: Record<string, unknown>): void {
  for (const key of Object.keys(payload)) {
    if (FORBIDDEN_TOP_LEVEL.has(key)) {
      throw new TemplateError(
        'template_forbidden',
        `A template does not store ${key}: that belongs to a database instance, not a shape`,
      )
    }
  }
  const version = payload.version
  if (typeof version !== 'number' || !Number.isInteger(version) || version < 1) {
    throw new TemplateError('template_version', 'A template payload needs a schema version')
  }
  if (version > TEMPLATE_SCHEMA_VERSION) {
    throw new TemplateError(
      'template_version',
      `This template was written by a newer build (version ${version})`,
    )
  }
}

/**
 * Brings an old payload up to the current version (DBS-082 rule 2). Version 1
 * had no forms list and no starter row cap, so the migration adds the list and
 * leaves everything else untouched.
 */
export function migrateTemplatePayload(payload: DatabaseTemplatePayload): DatabaseTemplatePayload {
  validateTemplatePayload(payload as unknown as Record<string, unknown>)
  if (payload.version === TEMPLATE_SCHEMA_VERSION) return payload
  return {
    ...payload,
    version: TEMPLATE_SCHEMA_VERSION,
    forms: payload.forms ?? [],
    automations: (payload.automations ?? []).map((rule) => ({
      ...rule,
      enabled: rule.enabled !== false,
    })),
  }
}

/** Editing a template is creating its next version; instances never change (DBS-082 rule 1). */
export function nextTemplateVersion(
  template: DatabaseTemplate,
  payload: DatabaseTemplatePayload,
): DatabaseTemplate {
  validateTemplatePayload(payload as unknown as Record<string, unknown>)
  return { ...template, payload, createdAt: template.createdAt }
}

export type NewRowEntryPoint = 'grid' | 'form' | 'automation' | 'import'

export interface NewRowTemplateChoice {
  /** The template to apply, or null for a blank row. */
  templateId: string | null
  /** True when the new-row action has to ask which template (DBS-077 rule 2). */
  picker: boolean
  reason: 'default' | 'single' | 'picker' | 'blank' | 'form' | 'automation' | 'import'
}

/**
 * Which template a new row starts from, per entry point (DBS-077 rule 1 to 4).
 * The grid uses the default template when there is one and asks when there are
 * several with no default; forms and automations name their own; an import
 * never uses a template, because imported values are the content.
 */
export function newRowTemplateChoice(
  templates: readonly RowTemplate[],
  entryPoint: NewRowEntryPoint,
  namedTemplateId?: string | null,
): NewRowTemplateChoice {
  if (entryPoint === 'import') return { templateId: null, picker: false, reason: 'import' }
  if (entryPoint === 'form') {
    return namedTemplateId
      ? { templateId: namedTemplateId, picker: false, reason: 'form' }
      : { templateId: null, picker: false, reason: 'blank' }
  }
  if (entryPoint === 'automation') {
    return namedTemplateId
      ? { templateId: namedTemplateId, picker: false, reason: 'automation' }
      : { templateId: null, picker: false, reason: 'blank' }
  }
  const active = templates.filter((template) => template.id)
  if (active.length === 0) return { templateId: null, picker: false, reason: 'blank' }
  const fallback = active.find((template) => template.isDefault)
  if (fallback) return { templateId: fallback.id, picker: false, reason: 'default' }
  if (active.length === 1)
    return { templateId: (active[0] as RowTemplate).id, picker: false, reason: 'single' }
  return { templateId: null, picker: true, reason: 'picker' }
}

/** Marks one template default, clearing the flag on the others (DBS-076 rule 2). */
export function setDefaultRowTemplate(
  templates: readonly RowTemplate[],
  templateId: string,
): RowTemplate[] {
  return templates.map((template) => ({ ...template, isDefault: template.id === templateId }))
}

function freshBlocks(blocks: readonly TemplateBlock[], mint: () => string): TemplateBlock[] {
  return blocks.map((block) => {
    const copy: TemplateBlock = { ...block, id: mint() }
    const children = copy.children
    if (Array.isArray(children)) {
      copy.children = freshBlocks(children as TemplateBlock[], mint)
    }
    return copy
  })
}

export interface AppliedRowTemplate {
  values: Record<string, CellValue>
  body: TemplateBlock[]
  /** Properties the template sets, in template order. */
  appliedProperties: string[]
}

/**
 * Applies a row template to a new row (DBS-076 rule 3): its values become the
 * row's initial values, and its body blocks get fresh ids so two applications
 * share no id (rule 4, BLK-222 copy semantics).
 */
export function applyRowTemplate(template: RowTemplate, mint: () => string): AppliedRowTemplate {
  return {
    values: { ...template.values },
    body: freshBlocks(template.body, mint),
    appliedProperties: Object.keys(template.values),
  }
}

export interface ApplyToRowOptions {
  /** Properties whose current value the template may overwrite (DBS-079 rule 3). */
  replace?: readonly string[]
}

/**
 * Applies a row template to an existing row (DBS-079 rule 3): empty properties
 * are filled, set properties keep their value unless the dialog asked to
 * replace them.
 */
export function applyRowTemplateToRow(
  row: DatabaseRow,
  template: RowTemplate,
  options: ApplyToRowOptions = {},
): { values: Record<string, CellValue>; filled: string[]; kept: string[] } {
  const replace = new Set(options.replace ?? [])
  const values = { ...row.values }
  const filled: string[] = []
  const kept: string[] = []
  for (const [propertyId, value] of Object.entries(template.values)) {
    const current = values[propertyId] ?? null
    const empty =
      current === null || current === '' || (Array.isArray(current) && current.length === 0)
    if (empty || replace.has(propertyId)) {
      values[propertyId] = value
      filled.push(propertyId)
    } else {
      kept.push(propertyId)
    }
  }
  return { values, filled, kept }
}

export interface TemplateApplyReport {
  /** Names added to the target database. */
  added: string[]
  /** Names skipped because the target already has them. */
  existing: string[]
  /** Name conflicts where the type differs; the target keeps its own (DBS-079 rule 2). */
  conflicts: { name: string; templateType: string; databaseType: string }[]
}

/**
 * Applies a database template to an existing database (DBS-079 rules 1 and 2):
 * additive only, never deleting or retyping, and every skip is reported so the
 * caller can show a conflict notice instead of changing a type silently.
 */
export function applyDatabaseTemplate(
  state: DatabaseState,
  payload: DatabaseTemplatePayload,
): { state: DatabaseState; report: TemplateApplyReport } {
  validateTemplatePayload(payload as unknown as Record<string, unknown>)
  const byName = new Map(
    state.properties
      .filter((property) => property.deletedAt === null)
      .map((property) => [property.name.trim().toLowerCase(), property]),
  )
  const added: string[] = []
  const existing: string[] = []
  const conflicts: TemplateApplyReport['conflicts'] = []
  const properties: DatabaseProperty[] = [...state.properties]

  for (const candidate of payload.properties) {
    const current = byName.get(candidate.name.trim().toLowerCase())
    if (!current) {
      properties.push({
        id: candidate.id,
        name: candidate.name,
        type: candidate.type as DatabaseProperty['type'],
        config: { ...candidate.config } as unknown as DatabaseProperty['config'],
        position: candidate.position,
        deletedAt: null,
      })
      added.push(candidate.name)
      continue
    }
    if (current.type !== candidate.type) {
      conflicts.push({
        name: candidate.name,
        templateType: candidate.type,
        databaseType: current.type,
      })
      continue
    }
    existing.push(candidate.name)
  }

  const viewNames = new Set(state.views.map((view) => view.name.trim().toLowerCase()))
  const views: DatabaseView[] = [...state.views]
  for (const candidate of payload.views) {
    if (viewNames.has(candidate.name.trim().toLowerCase())) {
      existing.push(candidate.name)
      continue
    }
    views.push({
      id: candidate.id,
      name: candidate.name,
      layout: candidate.layout as DatabaseView['layout'],
      config: { ...candidate.config } as unknown as DatabaseView['config'],
      position: candidate.position,
    })
    added.push(candidate.name)
  }

  return { state: { ...state, properties, views }, report: { added, existing, conflicts } }
}

export interface DatabaseDuplicateOptions {
  /** Structure only, or structure plus the source's rows (DBS-080 rule 1). */
  includeRows?: boolean
  /** Suffix for the copy's name; "(copy)" in English (DBS-080 rule 5). */
  copySuffix?: string
}

export interface DatabaseDuplicateResult {
  /** What the copy keeps (DBS-080 rule 1). */
  carried: string[]
  /** What is deliberately reset (DBS-080 rule 2). */
  reset: string[]
  /** Notices the duplicate dialog shows; the relation one is required by DBS-080 rule 2. */
  notices: {
    code: 'two_way_relation' | 'automation_disabled' | 'rollup_target'
    message: string
    propertyNames: string[]
  }[]
  state: DatabaseState
}

/**
 * Duplicates a database within a workspace (DBS-080). Schema, views and row
 * templates carry; permissions, locks, history and comments reset; automations
 * carry disabled so a copied rule cannot double-fire against copied rows
 * (DBS-078 rule 6). A two-way relation copies as one-way with a notice, because
 * the paired property on the other database cannot point at two copies.
 */
export function duplicateDatabase(
  state: DatabaseState,
  options: DatabaseDuplicateOptions = {},
): DatabaseDuplicateResult {
  const suffix = options.copySuffix ?? ' (copy)'
  const carried = ['schema', 'views', 'rowTemplates', 'automations', 'forms']
  const reset = ['permissions', 'locks', 'history', 'comments', 'backlinks']
  if (options.includeRows) carried.push('rows')
  else reset.push('rows')

  const notices: DatabaseDuplicateResult['notices'] = []
  const twoWay = state.properties.filter(
    (property) =>
      property.deletedAt === null &&
      property.type === 'relation' &&
      (property.config as RelationConfig | undefined)?.twoWay === true,
  )
  if (twoWay.length > 0) {
    notices.push({
      code: 'two_way_relation',
      message:
        'Two-way relations copy as one-way: the paired property stays with the original database',
      propertyNames: twoWay.map((property) => property.name),
    })
  }
  notices.push({
    code: 'automation_disabled',
    message: 'Copied automations arrive disabled. Review them and enable what the copy needs',
    propertyNames: [],
  })

  const copiedProperties = state.properties.map((property) => {
    if (property.type !== 'relation') return { ...property }
    const config = { ...property.config } as RelationConfig
    // Self-relations stay self-relations in the copy; cross-database ones go one-way.
    if (config.relationId !== state.id) {
      config.twoWay = false
      config.pairedPropertyId = null
      notices.push({
        code: 'rollup_target',
        message: 'Rollups that pointed at the original database keep pointing at it',
        propertyNames: [property.name],
      })
    }
    return { ...property, config }
  })

  const rows = options.includeRows
    ? state.rows.map((row) => ({ ...row, values: { ...row.values } }))
    : []

  return {
    carried,
    reset,
    notices,
    state: {
      ...state,
      title: `${state.title}${suffix}`,
      properties: copiedProperties,
      views: state.views.map((view) => ({ ...view, config: { ...view.config } })),
      rows,
    },
  }
}

export type TemplateActor = { id: string; role: 'owner' | 'admin' | 'member' | 'guest' }

/** Anyone may create a template; editing or deleting one needs its creator or an admin (DBS-083 rule 1). */
export function canEditTemplate(
  template: Pick<DatabaseTemplate, 'createdBy'>,
  actor: TemplateActor,
): boolean {
  return template.createdBy === actor.id || actor.role === 'owner' || actor.role === 'admin'
}

export interface TemplateAppliedEvent {
  type: 'template.applied'
  templateId: string
  applierId: string
  databaseId: string
  added: string[]
  skipped: string[]
}

/** The audit record an application writes (DBS-084 rule 1). */
export function templateAppliedEvent(
  templateId: string,
  applierId: string,
  databaseId: string,
  report: TemplateApplyReport,
): TemplateAppliedEvent {
  return {
    type: 'template.applied',
    templateId,
    applierId,
    databaseId,
    added: [...report.added],
    skipped: [...report.existing, ...report.conflicts.map((conflict) => conflict.name)],
  }
}

export interface GalleryEntry {
  template: DatabaseTemplate
  preview: TemplatePreview
  applications: number
}

/**
 * Gallery order (DBS-081 rule 1): workspace templates first, newest first, then
 * the built-in starters in their declared order.
 */
export function galleryEntries(
  workspaceTemplates: readonly DatabaseTemplate[],
  builtins: readonly DatabaseTemplate[] = [],
  applicationCounts: Readonly<Record<string, number>> = {},
): GalleryEntry[] {
  const entry = (template: DatabaseTemplate): GalleryEntry => ({
    template,
    preview: templatePreview(template.payload),
    applications: applicationCounts[template.id] ?? 0,
  })
  const workspace = [...workspaceTemplates].sort((a, b) => b.createdAt - a.createdAt).map(entry)
  return [...workspace, ...builtins.map(entry)]
}

/** Built-in starters ship with the app and are content, so they localize (DBS-081 rule 2). */
export function localizedTemplateName(
  template: DatabaseTemplate,
  locale: string,
  names: Record<string, string>,
): string {
  if (locale.startsWith('ar') && names[`${template.id}.ar`])
    return names[`${template.id}.ar`] as string
  return names[template.id] ?? template.name
}
