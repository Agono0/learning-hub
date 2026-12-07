/**
 * Which workspace an ink owner's strokes and regions belong to (#5116).
 *
 * The ink tables key a page by `ownerType:ownerId:pageNo` and carry no workspace of their own, so the
 * row that decides is the one the owner id names. An owner that names a reader source is answered by
 * the reader's own guard (`sourceFor`): a document in a workspace the caller has no seat in gets the
 * same 404 a document that does not exist gets, and the caller's role there decides whether the pen
 * may write at all. An owner that names no source (`note`, `page`, `review`) keeps the owner-only rule
 * the routes already had.
 *
 * The 404 for an unreadable id is deliberate: a `pdf-page` id that is not `<sourceId>-<page>` names no
 * document, and saying so is the same answer as a missing one, so the refusal cannot be used to learn
 * which document ids exist.
 */
import { isInkSourceOwnerType, sourceIdOfInkOwner } from '@learning-hub/core/ink/page'
import { ApiError } from '@/lib/api'
import { sourceFor } from '@/server/handlers/reading/guard'

type ActingPrincipal = Parameters<typeof sourceFor>[0]

/** `ink.read` on a document is the reader's `content.read`; the pen is its `content.edit`. */
const READING_NEED = { 'ink.read': 'content.read', 'ink.write': 'content.edit' } as const

export function assertInkOwnerScope(
  principal: ActingPrincipal,
  ownerType: string,
  ownerId: string,
  need: 'ink.read' | 'ink.write',
): void {
  if (!isInkSourceOwnerType(ownerType)) return
  const sourceId = sourceIdOfInkOwner(ownerType, ownerId)
  if (sourceId === null) throw new ApiError(404, 'not found', undefined, 'not_found')
  sourceFor(principal, sourceId, READING_NEED[need])
}
