/**
 * Saved graph filters and presets (spec 05.22 KNW-360 data, KNW-363 and KNW-364).
 *
 * Ownership rules enforced here, never trusted from the client:
 * - the owner id always comes from the caller (the server route's local
 *   actor), never from the request body;
 * - names are 1 to 60 characters and unique per owner (KNW-363 rule 2);
 * - an owner keeps at most 30 presets (rule 3);
 * - only the owner edits or deletes a preset; edits to a shared preset are
 *   visible to the workspace on save (KNW-364 rule 1);
 * - anyone can copy a workspace-shared preset into their own presets
 *   (rule 2); copies survive unsharing (rule 6);
 * - one default per owner per workspace for the graph view and one for the
 *   local graph (KNW-363 rule 5).
 */
import { and, asc, eq, or } from 'drizzle-orm'
import {
  validateFilter,
  validateGroups,
  type GraphFilter,
  type GraphGroup,
} from '@learning-hub/core/knowledge-graph/index'
import { getDb, type LearningHubDB } from '../client'
import { graphFilters, graphPresets, type GraphPresetRow } from '../schema'

export const PRESET_NAME_MAX = 60
export const PRESET_PER_OWNER_CAP = 30

export type PresetScope = 'personal' | 'workspace'
export type PresetDirection = 'in' | 'out' | 'both'

export interface GraphPresetView {
  id: string
  workspaceId: string
  ownerId: string
  name: string
  filter: GraphFilter
  groups: GraphGroup[]
  depth: number
  direction: PresetDirection
  display: Record<string, unknown>
  layoutSeed: string | null
  scope: PresetScope
  isDefaultGraph: boolean
  isDefaultLocal: boolean
  createdAt: number
  updatedAt: number
}

export type PresetProblem =
  | 'bad-name'
  | 'name-taken'
  | 'preset-cap'
  | 'bad-filter'
  | 'bad-groups'
  | 'bad-depth'
  | 'bad-direction'
  | 'not-found'
  | 'forbidden'

export class PresetError extends Error {
  readonly problem: PresetProblem
  readonly detail?: string
  constructor(problem: PresetProblem, message: string, detail?: string) {
    super(message)
    this.name = 'PresetError'
    this.problem = problem
    this.detail = detail
  }
}

function toView(r: GraphPresetRow): GraphPresetView {
  return {
    id: r.id,
    workspaceId: r.workspaceId,
    ownerId: r.ownerId,
    name: r.name,
    filter: r.filterJson as unknown as GraphFilter,
    groups: r.groupsJson as unknown as GraphGroup[],
    depth: r.depth,
    direction: r.direction,
    display: r.displayJson,
    layoutSeed: r.layoutSeed,
    scope: r.scope,
    isDefaultGraph: r.isDefaultGraph,
    isDefaultLocal: r.isDefaultLocal,
    createdAt: r.createdAt,
    updatedAt: r.updatedAt,
  }
}

function checkName(name: string): string {
  const trimmed = name.trim()
  const length = Array.from(trimmed).length
  if (length < 1 || length > PRESET_NAME_MAX) {
    throw new PresetError('bad-name', `A preset name is 1 to ${PRESET_NAME_MAX} characters.`)
  }
  return trimmed
}

function checkContent(
  filter: unknown,
  groups: unknown,
): { filter: GraphFilter; groups: GraphGroup[] } {
  const f = validateFilter(filter)
  if (!f.ok)
    throw new PresetError('bad-filter', 'The preset filter is invalid.', JSON.stringify(f.errors))
  const g = validateGroups(groups ?? [])
  if (!g.ok)
    throw new PresetError('bad-groups', 'The preset groups are invalid.', JSON.stringify(g.errors))
  return { filter: f.filter, groups: g.groups }
}

function checkDepthDirection(
  depth: unknown,
  direction: unknown,
): { depth: number; direction: PresetDirection } {
  const d = typeof depth === 'number' && Number.isInteger(depth) ? depth : 2
  if (d < 1 || d > 5) throw new PresetError('bad-depth', 'Preset depth is 1 to 5.')
  const dir = (direction ?? 'both') as PresetDirection
  if (dir !== 'in' && dir !== 'out' && dir !== 'both') {
    throw new PresetError('bad-direction', 'Preset direction is in, out or both.')
  }
  return { depth: d, direction: dir }
}

function newId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

/** The presets visible in a workspace: the owner's own plus workspace-shared ones. */
export function listGraphPresets(
  workspaceId: string,
  ownerId: string,
  db: LearningHubDB = getDb(),
): GraphPresetView[] {
  return db
    .select()
    .from(graphPresets)
    .where(
      and(
        eq(graphPresets.workspaceId, workspaceId),
        or(eq(graphPresets.ownerId, ownerId), eq(graphPresets.scope, 'workspace')),
      ),
    )
    .orderBy(asc(graphPresets.name))
    .all()
    .map(toView)
}

export function getGraphPreset(id: string, db: LearningHubDB = getDb()): GraphPresetView {
  const row = db.select().from(graphPresets).where(eq(graphPresets.id, id)).get()
  if (!row) throw new PresetError('not-found', 'Preset not found')
  return toView(row)
}

/**
 * The preset the id names, read inside the workspace the caller named (#8203).
 *
 * `getGraphPreset` answers by id alone, which is right for a caller that already holds an id it read
 * inside a scope. A route holds the id from the address and the workspace from the request, so the
 * two have to meet here: a preset in another workspace answers the same `not-found` a missing one
 * does, and the two answers cannot be told apart.
 */
export function getGraphPresetInWorkspace(
  id: string,
  workspaceId: string,
  db: LearningHubDB = getDb(),
): GraphPresetView {
  const row = db
    .select()
    .from(graphPresets)
    .where(and(eq(graphPresets.id, id), eq(graphPresets.workspaceId, workspaceId)))
    .get()
  if (!row) throw new PresetError('not-found', 'Preset not found')
  return toView(row)
}

export interface CreatePresetInput {
  workspaceId: string
  ownerId: string
  name: string
  filter: unknown
  groups?: unknown
  depth?: number
  direction?: string
  display?: Record<string, unknown>
  layoutSeed?: string | null
  scope?: PresetScope
}

export function createGraphPreset(
  input: CreatePresetInput,
  db: LearningHubDB = getDb(),
): GraphPresetView {
  const name = checkName(input.name)
  const { filter, groups } = checkContent(input.filter, input.groups)
  const { depth, direction } = checkDepthDirection(input.depth, input.direction)
  const owned = db.select().from(graphPresets).where(eq(graphPresets.ownerId, input.ownerId)).all()
  if (owned.length >= PRESET_PER_OWNER_CAP) {
    throw new PresetError('preset-cap', `You can keep ${PRESET_PER_OWNER_CAP} presets.`)
  }
  if (owned.some((p) => p.name === name)) {
    throw new PresetError('name-taken', 'You already have a preset with that name.')
  }
  const now = Date.now()
  const row: GraphPresetRow = {
    id: newId('gpreset'),
    workspaceId: input.workspaceId,
    ownerId: input.ownerId,
    name,
    filterJson: filter as unknown as Record<string, unknown>,
    groupsJson: groups as unknown as unknown[],
    depth,
    direction,
    displayJson: input.display ?? {},
    layoutSeed: input.layoutSeed ?? null,
    scope: input.scope === 'workspace' ? 'workspace' : 'personal',
    isDefaultGraph: false,
    isDefaultLocal: false,
    createdAt: now,
    updatedAt: now,
  }
  db.insert(graphPresets).values(row).run()
  return toView(row)
}

export interface UpdatePresetInput {
  name?: string
  filter?: unknown
  groups?: unknown
  depth?: number
  direction?: string
  display?: Record<string, unknown>
  layoutSeed?: string | null
}

/** Owner-only edit; a shared preset shows the new state to the workspace on save (KNW-364 rule 1). */
export function updateGraphPreset(
  id: string,
  ownerId: string,
  workspaceId: string,
  patch: UpdatePresetInput,
  db: LearningHubDB = getDb(),
): GraphPresetView {
  // The workspace first (#8203): a preset in another workspace is not found, not forbidden, so the
  // refusal cannot be used to learn that the id exists somewhere else.
  const current = getGraphPresetInWorkspace(id, workspaceId, db)
  if (current.ownerId !== ownerId)
    throw new PresetError('forbidden', 'Only the owner can edit a preset.')
  const name = patch.name !== undefined ? checkName(patch.name) : current.name
  if (name !== current.name) {
    const clash = db
      .select()
      .from(graphPresets)
      .where(and(eq(graphPresets.ownerId, ownerId), eq(graphPresets.name, name)))
      .all()
    if (clash.some((p) => p.id !== id))
      throw new PresetError('name-taken', 'You already have a preset with that name.')
  }
  const content =
    patch.filter !== undefined || patch.groups !== undefined
      ? checkContent(patch.filter ?? current.filter, patch.groups ?? current.groups)
      : { filter: current.filter, groups: current.groups }
  const dd = checkDepthDirection(patch.depth ?? current.depth, patch.direction ?? current.direction)
  db.update(graphPresets)
    .set({
      name,
      filterJson: content.filter as unknown as Record<string, unknown>,
      groupsJson: content.groups as unknown as unknown[],
      depth: dd.depth,
      direction: dd.direction,
      displayJson: patch.display ?? current.display,
      layoutSeed: patch.layoutSeed === undefined ? current.layoutSeed : patch.layoutSeed,
      updatedAt: Date.now(),
    })
    .where(eq(graphPresets.id, id))
    .run()
  return getGraphPreset(id, db)
}

/** Copies a workspace-shared preset into the caller's own presets (KNW-364 rule 2). */
export function copyGraphPreset(
  id: string,
  ownerId: string,
  workspaceId: string,
  db: LearningHubDB = getDb(),
): GraphPresetView {
  const source = getGraphPreset(id, db)
  if (source.workspaceId !== workspaceId) throw new PresetError('not-found', 'Preset not found')
  if (source.scope !== 'workspace' && source.ownerId !== ownerId) {
    throw new PresetError('forbidden', 'That preset is not shared.')
  }
  return createGraphPreset(
    {
      workspaceId,
      ownerId,
      name: source.name,
      filter: source.filter,
      groups: source.groups,
      depth: source.depth,
      direction: source.direction,
      display: source.display,
      layoutSeed: source.layoutSeed,
    },
    db,
  )
}

/** Owner-only scope change (KNW-364). Unsharing keeps copies others made (rule 6): copies are rows. */
export function setGraphPresetScope(
  id: string,
  ownerId: string,
  workspaceId: string,
  scope: PresetScope,
  db: LearningHubDB = getDb(),
): GraphPresetView {
  const current = getGraphPresetInWorkspace(id, workspaceId, db)
  if (current.ownerId !== ownerId)
    throw new PresetError('forbidden', 'Only the owner can share a preset.')
  if (scope !== 'personal' && scope !== 'workspace') {
    throw new PresetError('bad-filter', 'Scope is personal or workspace.')
  }
  db.update(graphPresets).set({ scope, updatedAt: Date.now() }).where(eq(graphPresets.id, id)).run()
  return getGraphPreset(id, db)
}

/**
 * Marks one preset as the default for the graph view or the local graph
 * (KNW-363 rule 5). Setting one clears the others of the same kind for the
 * owner in the workspace; passing null clears the default.
 */
export function setGraphPresetDefault(
  id: string,
  ownerId: string,
  workspaceId: string,
  kind: 'graph' | 'local',
  on: boolean,
  db: LearningHubDB = getDb(),
): GraphPresetView | null {
  // The workspace first (#8203): a preset in another workspace answers not-found whatever its owner,
  // so the refusal cannot say whether the id exists elsewhere.
  const current = getGraphPresetInWorkspace(id, workspaceId, db)
  if (current.ownerId !== ownerId)
    throw new PresetError('forbidden', 'Only the owner sets a default.')
  db.update(graphPresets)
    .set(kind === 'graph' ? { isDefaultGraph: false } : { isDefaultLocal: false })
    .where(and(eq(graphPresets.ownerId, ownerId), eq(graphPresets.workspaceId, workspaceId)))
    .run()
  if (!on) return null
  db.update(graphPresets)
    .set(kind === 'graph' ? { isDefaultGraph: true } : { isDefaultLocal: true })
    .where(eq(graphPresets.id, id))
    .run()
  return getGraphPreset(id, db)
}

export function deleteGraphPreset(
  id: string,
  ownerId: string,
  workspaceId: string,
  db: LearningHubDB = getDb(),
): void {
  const current = getGraphPresetInWorkspace(id, workspaceId, db)
  if (current.ownerId !== ownerId)
    throw new PresetError('forbidden', 'Only the owner can delete a preset.')
  db.delete(graphPresets).where(eq(graphPresets.id, id)).run()
}

/* -------------------------------------------------------------------------- */
/* Saved filters (KNW-360 data)                                                */
/* -------------------------------------------------------------------------- */

export interface GraphFilterView {
  id: string
  ownerId: string
  name: string
  filter: GraphFilter
  scope: PresetScope
  createdAt: number
  updatedAt: number
}

export function listGraphFilters(ownerId: string, db: LearningHubDB = getDb()): GraphFilterView[] {
  return db
    .select()
    .from(graphFilters)
    .where(or(eq(graphFilters.ownerId, ownerId), eq(graphFilters.scope, 'workspace')))
    .orderBy(asc(graphFilters.name))
    .all()
    .map((r) => ({
      id: r.id,
      ownerId: r.ownerId,
      name: r.name,
      filter: r.filterJson as unknown as GraphFilter,
      scope: r.scope,
      createdAt: r.createdAt,
      updatedAt: r.updatedAt,
    }))
}

export function saveGraphFilter(
  input: { ownerId: string; name: string; filter: unknown; scope?: PresetScope },
  db: LearningHubDB = getDb(),
): GraphFilterView {
  const name = checkName(input.name)
  const { filter } = checkContent(input.filter, [])
  const now = Date.now()
  const row = {
    id: newId('gfilter'),
    ownerId: input.ownerId,
    name,
    filterJson: filter as unknown as Record<string, unknown>,
    scope: (input.scope === 'workspace' ? 'workspace' : 'personal') as PresetScope,
    createdAt: now,
    updatedAt: now,
  }
  db.insert(graphFilters).values(row).run()
  return {
    id: row.id,
    ownerId: row.ownerId,
    name,
    filter,
    scope: row.scope,
    createdAt: now,
    updatedAt: now,
  }
}

export function deleteGraphFilter(id: string, ownerId: string, db: LearningHubDB = getDb()): void {
  const row = db.select().from(graphFilters).where(eq(graphFilters.id, id)).get()
  if (!row) throw new PresetError('not-found', 'Filter not found')
  if (row.ownerId !== ownerId)
    throw new PresetError('forbidden', 'Only the owner can delete a filter.')
  db.delete(graphFilters).where(eq(graphFilters.id, id)).run()
}
