/**
 * The region a workspace lives in (spec 11.18, PRM-220). One column, read only: the region is fixed
 * at creation and there is no move path, so nothing here updates it. A workspace from before regions
 * existed reads back as the default with `assigned: true`, which is the recorded assignment.
 */
import { eq } from 'drizzle-orm'
import { itemRegion, legacyAssignment, type RegionCode } from '@learning-hub/core/regions'
import { getDb, type LearningHubDB } from '../index'
import { workspaces } from '../schema'

export function readWorkspaceRegion(
  workspaceId: string,
  db: LearningHubDB = getDb(),
): { region: RegionCode; assigned: boolean } {
  const row = db
    .select({ region: workspaces.region })
    .from(workspaces)
    .where(eq(workspaces.id, workspaceId))
    .get()
  if (!row) return legacyAssignment(null)
  return { region: itemRegion(row.region), assigned: legacyAssignment(row.region).assigned }
}
