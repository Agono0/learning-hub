/**
 * A deck id in a request body is a number until it is checked against the caller's workspace.
 *
 * The card writers take a card's workspace from its deck, which is right for the row and useless as a
 * guard: an unchecked id files the card in another workspace's deck and labels the card with that
 * workspace, so the result looks legitimate in the tenancy data. The check therefore belongs here,
 * where the principal is known, and it refuses by code rather than by pretending the deck does not
 * exist - a caller in the wrong workspace and a caller naming a deleted deck are different mistakes.
 */
import { eq } from 'drizzle-orm'
import { db } from '@learning-hub/db/client'
import { decks } from '@learning-hub/db/schema/01-content'
import { ApiError } from '@/lib/api'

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
