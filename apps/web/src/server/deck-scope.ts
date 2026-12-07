/**
 * A deck id in a request body is a number until it is checked against the caller's workspace.
 *
 * The card writers take a card's workspace from its deck, which is right for the row and useless as a
 * guard: an unchecked id files the card in another workspace's deck and labels the card with that
 * workspace, so the result looks legitimate in the tenancy data. The check therefore belongs here,
 * where the principal is known, and it refuses by code rather than by pretending the deck does not
 * exist - a caller in the wrong workspace and a caller naming a deleted deck are different mistakes.
 */
import { eq, isNull } from 'drizzle-orm'
import { db } from '@learning-hub/db/client'
import { decks } from '@learning-hub/db/schema/01-content'
import { ApiError } from '@/lib/api'
import { requireSeat, type Principal } from '@/lib/auth'

/**
 * The decks that belong to the caller's workspace, for a lookup by name or for "the first deck".
 * A null workspace is the install's own content, so it matches null rather than matching nothing -
 * `eq(column, null)` would compile and never match, which is the quiet way to lose a row.
 */
export function sameDeckWorkspace(workspaceId: string | null) {
  return workspaceId === null ? isNull(decks.workspaceId) : eq(decks.workspaceId, workspaceId)
}

export function requireDeckInWorkspace(deckId: number, workspaceId: string | null): void {
  const deck = db
    .select({ workspaceId: decks.workspaceId })
    .from(decks)
    .where(eq(decks.id, deckId))
    .get()
  if (!deck) throw new ApiError(404, 'That deck does not exist', undefined, 'deck_not_found')
  if (deck.workspaceId !== workspaceId)
    throw new ApiError(403, 'That deck is not in this workspace', undefined, 'deck_not_in_workspace')
}

/**
 * A card addressed by its own id: the path carries the card, the body carries content, and nothing
 * in the request names a workspace. `holdKeyToItsWorkspace` holds a key to its pin against a
 * workspace id in the query or the body, so for this shape there is nothing for it to compare, and
 * a key pinned to one workspace read and rewrote cards in another (#3305). The seat on the card's
 * own workspace is what has to answer, so the deck is read here and the seat is checked against it.
 *
 * A deck written before decks carried a workspace belongs to the install rather than to any one
 * workspace, so only a session may touch its cards; a key always carries a pin, and a pin that
 * names no workspace cannot be shown to hold that deck.
 */
export function requireCardInCallerWorkspace(principal: Principal, deckId: number): void {
  const deck = db
    .select({ workspaceId: decks.workspaceId })
    .from(decks)
    .where(eq(decks.id, deckId))
    .get()
  if (!deck) throw new ApiError(404, 'That deck does not exist', undefined, 'deck_not_found')
  if (deck.workspaceId === null) {
    if (principal.workspaceId !== null)
      throw new ApiError(
        403,
        'That deck is not in this workspace',
        undefined,
        'deck_not_in_workspace',
      )
    return
  }
  requireSeat(principal, deck.workspaceId)
}
