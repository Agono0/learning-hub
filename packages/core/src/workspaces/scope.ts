import { PageError, type Page, type PageMap } from '../pages/types'
import { requirePageId } from '../pages/validation'

export interface Workspace {
  id: string
  name: string
  icon: string | null
  createdAt: number
  deletedAt: number | null
}
export const MAX_WORKSPACES = 20
/**
 * No implicit fallback to another workspace is permitted.
 *
 * It reads the id and the deletion mark, and nothing else, so a caller that has only those two
 * fields can use it without inventing the rest of the record.
 */
export function requireWorkspace<T extends { id: string; deletedAt: number | null }>(
  workspaces: ReadonlyMap<string, T>,
  id: string,
): T {
  requirePageId(id, 'workspace id')
  const workspace = workspaces.get(id)
  if (!workspace || workspace.deletedAt !== null)
    throw new PageError('workspace_unavailable', 'Workspace is unavailable')
  return workspace
}
export function workspacePages(
  pages: PageMap,
  workspaceId: string,
  includeDeleted = false,
): Page[] {
  requirePageId(workspaceId, 'workspace id')
  return [...pages.values()].filter(
    (page) => page.workspaceId === workspaceId && (includeDeleted || page.deletedAt === null),
  )
}
