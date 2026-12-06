import { asc, eq, isNull } from 'drizzle-orm'
import { DEFAULT_REGION, isRegionCode } from '@learning-hub/core/regions/index'
import { newBlockId } from '@learning-hub/core/blocks/index'
import { PageError } from '@learning-hub/core/pages/index'
import {
  MAX_WORKSPACES,
  WORKSPACE_RECOVERY_MS,
  checkWorkspaceEdit,
  deleteConfirmed,
  isRecoverable,
} from '@learning-hub/core/workspaces/index'
import { getDb, type LearningHubDB } from '../client'
import { pageWorkspaces } from '../schema'
import { withTransaction } from '../transaction'

export const PERSONAL_PAGE_WORKSPACE = '00000000000000000000000001'
/** The refusal names the limit and what to do about it: a limit with no number is a dead end. */
function workspaceLimitRefusal(action: 'create' | 'restore'): PageError {
  const remedy =
    action === 'create'
      ? 'Delete one you no longer use, or restore a deleted one instead of creating a new one.'
      : 'Delete one you no longer use before restoring this one.'
  return new PageError(
    'workspace_limit',
    `You can keep at most ${MAX_WORKSPACES} workspaces. ${remedy}`,
  )
}
export function listPageWorkspaces(
  db: LearningHubDB = getDb(),
  opts: { includeDeleted?: boolean } = {},
) {
  // A caller that has to tell "deleted" from "never yours" needs the deleted rows too, and the row
  // it needs is the one the live list leaves out on purpose.
  //
  // The order is part of the contract, not a nicety: callers take the first row as "the workspace"
  // (the app shell's active-workspace fallback does exactly that), so an unordered list hands that
  // choice to the storage engine. Oldest first, id as the tie-break, keeps the personal workspace
  // at the top for an install that never made another.
  if (opts.includeDeleted)
    return db
      .select()
      .from(pageWorkspaces)
      .orderBy(asc(pageWorkspaces.createdAt), asc(pageWorkspaces.id))
      .all()
  return db
    .select()
    .from(pageWorkspaces)
    .where(isNull(pageWorkspaces.deletedAt))
    .orderBy(asc(pageWorkspaces.createdAt), asc(pageWorkspaces.id))
    .all()
}
/**
 * Whether a shared link in this page workspace may open a guest session (PRO-002). A workspace that
 * cannot be read, or that is deleted, answers no: a privacy switch that cannot be read must never
 * open a session.
 */
export function pageWorkspaceAllowsGuests(id: string, db: LearningHubDB = getDb()): boolean {
  try {
    const row = db.select().from(pageWorkspaces).where(eq(pageWorkspaces.id, id)).get()
    return row !== undefined && row.deletedAt === null && row.guestSessionsEnabled === true
  } catch {
    return false
  }
}
export function ensurePersonalPageWorkspace(db: LearningHubDB = getDb()) {
  db.insert(pageWorkspaces)
    .values({ id: PERSONAL_PAGE_WORKSPACE, name: 'Personal', createdAt: Date.now() })
    .onConflictDoNothing()
    .run()
  return PERSONAL_PAGE_WORKSPACE
}
export function createPageWorkspace(
  name: string,
  db: LearningHubDB = getDb(),
  region: string = DEFAULT_REGION,
) {
  const title = name.trim()
  if (!title || title.length > 200)
    throw new PageError('invalid_name', 'Workspace name must contain 1 to 200 characters')
  return withTransaction((tx) => {
    const rows = tx.select().from(pageWorkspaces).where(isNull(pageWorkspaces.deletedAt)).all()
    if (rows.length >= MAX_WORKSPACES) throw workspaceLimitRefusal('create')
    const workspace = {
      id: newBlockId(),
      name: title,
      region: isRegionCode(region) ? region : DEFAULT_REGION,
      icon: null,
      createdAt: Date.now(),
      deletedAt: null,
    }
    tx.insert(pageWorkspaces).values(workspace).run()
    return workspace
  }, db)
}
export function assertStoredWorkspace(id: string, db: LearningHubDB = getDb()) {
  const row = db.select().from(pageWorkspaces).where(eq(pageWorkspaces.id, id)).get()
  if (!row || row.deletedAt !== null)
    throw new PageError('workspace_unavailable', 'Workspace is unavailable')
  return row
}

/** Rename and re-icon a workspace (PGS-007 rule 4). A deleted workspace cannot be edited. */
export function updatePageWorkspace(
  id: string,
  input: { name?: string; icon?: string | null; guestSessionsEnabled?: boolean },
  db: LearningHubDB = getDb(),
) {
  const row = assertStoredWorkspace(id, db)
  const error = checkWorkspaceEdit(input)
  if (error) throw new PageError(error === 'invalid-name' ? 'invalid_name' : 'invalid_icon', error)
  const set: { name?: string; icon?: string | null; guestSessionsEnabled?: boolean } = {}
  if (input.name !== undefined) set.name = input.name.trim()
  if (input.icon !== undefined) set.icon = input.icon
  if (input.guestSessionsEnabled !== undefined)
    set.guestSessionsEnabled = input.guestSessionsEnabled
  if (Object.keys(set).length)
    db.update(pageWorkspaces).set(set).where(eq(pageWorkspaces.id, id)).run()
  return { ...row, ...set }
}

/**
 * Delete with typed confirmation (PGS-007 rule 5). The row keeps its pages and gets `deletedAt`, so
 * the workspace can be restored for 30 days. The built-in personal workspace cannot be deleted.
 */
export function deletePageWorkspace(
  id: string,
  typedName: string,
  opts: { db?: LearningHubDB; now?: number } = {},
) {
  const db = opts.db ?? getDb()
  const row = assertStoredWorkspace(id, db)
  if (id === PERSONAL_PAGE_WORKSPACE)
    throw new PageError('workspace_protected', 'The personal workspace cannot be deleted')
  if (!deleteConfirmed(row.name, typedName))
    throw new PageError('confirmation_mismatch', 'Type the workspace name to delete it')
  const deletedAt = opts.now ?? Date.now()
  db.update(pageWorkspaces).set({ deletedAt }).where(eq(pageWorkspaces.id, id)).run()
  return { id, deletedAt, recoverUntil: deletedAt + WORKSPACE_RECOVERY_MS }
}

/** Bring a deleted workspace back inside its recovery window; the 20 workspace limit still holds. */
export function restorePageWorkspace(id: string, opts: { db?: LearningHubDB; now?: number } = {}) {
  const db = opts.db ?? getDb()
  const now = opts.now ?? Date.now()
  const row = db.select().from(pageWorkspaces).where(eq(pageWorkspaces.id, id)).get()
  if (!row || !isRecoverable(row.deletedAt, now))
    throw new PageError('workspace_unavailable', 'Workspace is unavailable')
  if (listPageWorkspaces(db).length >= MAX_WORKSPACES) throw workspaceLimitRefusal('restore')
  db.update(pageWorkspaces).set({ deletedAt: null }).where(eq(pageWorkspaces.id, id)).run()
  return { ...row, deletedAt: null }
}
