import { eq, isNull } from 'drizzle-orm'
import { DEFAULT_REGION, isRegionCode } from '@learning-hub/core/regions/index'
import { newBlockId } from '@learning-hub/core/blocks/index'
import { PageError } from '@learning-hub/core/pages/index'
import { MAX_WORKSPACES } from '@learning-hub/core/workspaces/index'
import { getDb, type LearningHubDB } from '../index'
import { pageWorkspaces } from '../schema'
import { withTransaction } from '../transaction'

export const PERSONAL_PAGE_WORKSPACE = '00000000000000000000000001'
export function listPageWorkspaces(db: LearningHubDB = getDb()) {
  return db.select().from(pageWorkspaces).where(isNull(pageWorkspaces.deletedAt)).all()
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
  region: string = DEFAULT_REGION,
  db: LearningHubDB = getDb(),
) {
  const title = name.trim()
  if (!title || title.length > 200)
    throw new PageError('invalid_name', 'Workspace name must contain 1 to 200 characters')
  return withTransaction((tx) => {
    const rows = tx.select().from(pageWorkspaces).where(isNull(pageWorkspaces.deletedAt)).all()
    if (rows.length >= MAX_WORKSPACES)
      throw new PageError('workspace_limit', 'At most 20 local workspaces are allowed')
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
