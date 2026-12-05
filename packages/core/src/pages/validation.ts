import { isBlockId } from '../blocks/ids'
import { isPosition } from '../blocks/order'
import { PAGE_KINDS, PageError, type Page } from './types'

export function requirePageId(id: unknown, field = 'page id'): asserts id is string {
  if (!isBlockId(id)) throw new PageError('invalid_id', `${field} must be a ULID`)
}
export function requireTimestamp(value: unknown, field: string): asserts value is number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 0)
    throw new PageError('invalid_time', `${field} must be a nonnegative safe integer`)
}
/** Reject invalid state at the boundary instead of repairing ownership silently. */
export function validatePage(page: Page): void {
  requirePageId(page.id)
  requirePageId(page.workspaceId, 'workspace id')
  if (page.parentId !== null) requirePageId(page.parentId, 'parent id')
  if (page.id === page.parentId) throw new PageError('cycle', 'A page cannot parent itself')
  if (!PAGE_KINDS.includes(page.kind)) throw new PageError('invalid_kind', 'Unknown page kind')
  if (typeof page.title !== 'string' || page.title.length > 4096)
    throw new PageError('invalid_title', 'A page title must be text of at most 4096 UTF-16 units')
  if (!isPosition(page.position)) throw new PageError('invalid_position', 'Invalid page order')
  if (typeof page.locked !== 'boolean') throw new PageError('invalid_lock', 'Invalid lock state')
  requireTimestamp(page.createdAt, 'createdAt')
  requireTimestamp(page.updatedAt, 'updatedAt')
  if (page.updatedAt < page.createdAt)
    throw new PageError('invalid_time', 'updatedAt cannot precede createdAt')
  if ((page.deletedAt === null) !== (page.deletedRootId === null))
    throw new PageError('invalid_deletion', 'Deletion time and operation id must both be present')
  if (page.deletedAt !== null) requireTimestamp(page.deletedAt, 'deletedAt')
  if (page.deletedRootId !== null) requirePageId(page.deletedRootId, 'deletion operation id')
  if (page.icon !== null && typeof page.icon !== 'string')
    throw new PageError('invalid_icon', 'Icon must be text or null')
  for (const [key, value] of [
    ['properties', page.properties],
    ['cover', page.cover],
  ] as const) {
    if (
      (value === null && key !== 'cover') ||
      (value !== null && (typeof value !== 'object' || Array.isArray(value)))
    )
      throw new PageError('invalid_metadata', `${key} must be a record`)
  }
}
