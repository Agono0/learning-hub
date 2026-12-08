/**
 * A deck id in a request body is a number until it is checked against the caller's workspace.
 *
 * The card writers take a card's workspace from its deck, which is right for the row and useless as a
 * guard: an unchecked id files the card in another workspace's deck and labels the card with that
 * workspace, so the result looks legitimate in the tenancy data. The check therefore belongs here,
 * where the principal is known, and it refuses by code rather than by pretending the deck does not
 * exist - a caller in the wrong workspace and a caller naming a deleted deck are different mistakes.
 */
import { eq, isNull, or } from 'drizzle-orm'
import { db } from '@learning-hub/db/client'
import { cards, decks } from '@learning-hub/db/schema/01-content'
import { ApiError } from '@/lib/api'
import { requireSeat, requireWorkspaceMember, type Principal } from '@/lib/auth'
import { writeScope } from '@/server/write-scope'
import { LOCAL_WORKSPACE_ID, isInstallScope } from '@learning-hub/db/repos/plans-usage'
import { installScopeValueMatches } from '@learning-hub/db/repos/install-scope'

/**
 * The decks that belong to the caller's workspace, for a lookup by name or for "the first deck".
 * A null workspace is the install's own content, so it matches null rather than matching nothing -
 * `eq(column, null)` would compile and never match, which is the quiet way to lose a row.
 */
export function sameDeckWorkspace(workspaceId: string | null) {
  return isInstallScope(workspaceId)
    ? or(isNull(decks.workspaceId), eq(decks.workspaceId, LOCAL_WORKSPACE_ID))
    : eq(decks.workspaceId, workspaceId)
}

/**
 * The same null-safe workspace predicate as {@link sameDeckWorkspace}, over another table's column.
 *
 * Cards and review rows carry their own workspace column, and a route that reads them across tables
 * needs the same rule for each. A null workspace is the install's own content, so it matches null
 * rather than matching nothing: `eq(column, null)` compiles and never matches, which is the quiet way
 * to lose a row.
 */
export function inCallerWorkspace(
  column: Parameters<typeof isNull>[0],
  workspaceId: string | null,
) {
  // The install's own scope answers to two spellings while the backfill is pending: `null`, and the
  // `'local'` sentinel the reading and exam families still write. Matching only one of them loses
  // every row written in the other, so the install arm matches both (#8304).
  return isInstallScope(workspaceId)
    ? or(isNull(column), eq(column, LOCAL_WORKSPACE_ID))
    : eq(column, workspaceId)
}

/**
 * A deck addressed by its own id: the path carries the deck and nothing in the request names a
 * workspace, so `holdKeyToItsWorkspace` has no pin to compare and the route has to check the seat
 * on the deck's own workspace (#3305).
 *
 * A deck written before decks carried a workspace belongs to the install rather than to any one
 * workspace, so only a session may act on it: a key always carries a pin, and a pin that names no
 * workspace cannot be shown to hold that deck.
 */
export function requireDeckRowInCallerWorkspace(
  principal: Principal,
  workspaceId: string | null,
): void {
  // The null arm keeps asking the PIN, because its question is different: a caller whose session or
  // key names a workspace must not reach install-level content. The set arm asks the scope the write
  // would use, because that is what puts a workspace on a deck: an owner who created a workspace
  // holds a seat in it while their session is not pinned to it, and comparing against the pin
  // refused them their own workspace's decks (#7089).
  const caller = writeScope(principal).workspaceId
  if (workspaceId === null) {
    if (principal.workspaceId !== null)
      throw new ApiError(
        403,
        'That deck is not in this workspace',
        undefined,
        'deck_not_in_workspace',
      )
    return
  }
  // The route answers `deck_not_in_workspace` for a deck in another workspace, which is the
  // contract `tests/deck-scope-api.test.ts` pins for the whole deck family. Answering `wrong_workspace`
  // here would make reset-settings the one deck route with a different refusal for the same fact.
  if (workspaceId !== caller)
    throw new ApiError(
      403,
      'That deck is not in this workspace',
      undefined,
      'deck_not_in_workspace',
    )
  requireSeat(principal, workspaceId)
}

/**
 * A deck named by its own id, checked against the caller's SCOPE rather than their workspace label.
 *
 * The helper this replaced compared the deck's workspace to the label the session was minted with,
 * and it is deleted rather than left beside this one: it encoded the comparison #8299 removed, and a
 * function with the right name and the wrong comparison is how that 404 comes back. That comparison
 * refused an API key pinned elsewhere, which is most of the traffic, and it did not ask for a seat:
 * a session whose workspace label outlived the member row that made it a seat still matched its own
 * label and reached the deck (#7625). This reads the
 * deck's workspace and hands it to {@link requireDeckRowInCallerWorkspace}, which compares against
 * `writeScope(principal).workspaceId` and then calls `requireSeat` - so the answer is the seat's.
 *
 * The refusal codes are the ones the deck family already answers: `deck_not_found` for an id that
 * names no deck, and `deck_not_in_workspace` (from the helper) for a deck in another workspace.
 */
export function requireDeckInCallerScope(deckId: number, principal: Principal): void {
  const deck = db
    .select({ workspaceId: decks.workspaceId })
    .from(decks)
    .where(eq(decks.id, deckId))
    .get()
  if (!deck) throw new ApiError(404, 'That deck does not exist', undefined, 'deck_not_found')
  requireDeckRowInCallerWorkspace(principal, deck.workspaceId)
}

/**
 * A deck named by a request whose workspace is resolved as a string rather than as the principal's
 * own workspace - the reading family, where the install's own content is `local` and every read
 * and write names it explicitly.
 *
 * A deck in another named workspace is refused. A deck that predates workspaces carries `null` and
 * belongs to the install, which every workspace on the install already has, so it is admitted: the
 * cards created into it are shared content, not a leak.
 */
export function requireDeckInReadingWorkspace(deckId: number, workspaceId: string | null): void {
  const deck = db
    .select({ workspaceId: decks.workspaceId })
    .from(decks)
    .where(eq(decks.id, deckId))
    .get()
  if (!deck) throw new ApiError(404, 'That deck does not exist', undefined, 'deck_not_found')
  if (deck.workspaceId !== null && !installScopeValueMatches(deck.workspaceId, workspaceId))
    throw new ApiError(
      403,
      'That deck is not in this workspace',
      undefined,
      'deck_not_in_workspace',
    )
}

/**
 * A card id in a request body is checked the same way, through the deck the card belongs to.
 *
 * A card in another workspace and a card that is not there answer alike: 404 `card_not_found`. A
 * 403 for the first and a 404 for the second would tell a stranger which ids are real, so the
 * refusal here is deliberately the same answer for both.
 */
export function requireCardInWorkspace(cardId: number, workspaceId: string | null): void {
  const row = db
    .select({ workspaceId: decks.workspaceId })
    .from(cards)
    .innerJoin(decks, eq(cards.deckId, decks.id))
    .where(eq(cards.id, cardId))
    .get()
  // A card in another workspace and a card that is not there answer alike, as above. An install deck
  // carries a null workspace and belongs to every workspace on the install (#7089), so it is admitted
  // rather than compared: strict equality refused a pinned member the install's own content, which is
  // the normal case broken, and this is the rule `requireCardInNamedWorkspace` and
  // `requireDeckInReadingWorkspace` already spell (#8299).
  if (!row || (row.workspaceId !== null && row.workspaceId !== workspaceId))
    throw new ApiError(404, 'That card does not exist', undefined, 'card_not_found')
}

/**
 * A deck named by a request whose workspace is a string rather than the principal's own workspace -
 * the exam family, where the workspace is the sitting's. An install deck (`null`) is content every
 * workspace on the install already has, so it is admitted; another named workspace's deck is not.
 * This is the same admission rule as `requireDeckInReadingWorkspace`, kept as its own name because
 * the exam routes resolve their workspace through `examWorkspace` rather than through `sourcesWorkspace`.
 */
export function requireDeckInNamedWorkspace(deckId: number, workspaceId: string): void {
  const deck = db
    .select({ workspaceId: decks.workspaceId })
    .from(decks)
    .where(eq(decks.id, deckId))
    .get()
  if (!deck) throw new ApiError(404, 'That deck does not exist', undefined, 'deck_not_found')
  if (deck.workspaceId !== null && deck.workspaceId !== workspaceId)
    throw new ApiError(
      403,
      'That deck is not in this workspace',
      undefined,
      'deck_not_in_workspace',
    )
}

/**
 * The same check for a card in a string workspace. A card in another workspace and a card that is
 * not there answer alike, 404 `card_not_found`, so the answer does not say which ids are real.
 */
export function requireCardInNamedWorkspace(cardId: number, workspaceId: string): void {
  const row = db
    .select({ workspaceId: decks.workspaceId })
    .from(cards)
    .innerJoin(decks, eq(cards.deckId, decks.id))
    .where(eq(cards.id, cardId))
    .get()
  if (!row || (row.workspaceId !== null && row.workspaceId !== workspaceId))
    throw new ApiError(404, 'That card does not exist', undefined, 'card_not_found')
}

/**
 * A card addressed by its own id in the path: the row's workspace has to be one the caller can
 * reach, and the capability check cannot answer that (#7089).
 *
 * A capability says the caller may act in a workspace; the id in the address says nothing about
 * which workspace the row is in. So the row is read first and the workspace it names is the scope of
 * the rest of the request. A card in another workspace and a card that is not there answer the same
 * 404, the way every id-addressed resource here does, so an id cannot be walked from one upward.
 *
 * A card that predates workspaces takes its workspace from its deck and carries `null` when the deck
 * does: that is the install's own content, which every workspace on the install already has. The one
 * caller that may not touch it is a key pinned to a tenant workspace, because the pin is the whole of
 * a key's reach.
 */
export function requireCardReachable(principal: Principal, cardId: number): void {
  const row = db
    .select({ workspaceId: decks.workspaceId })
    .from(cards)
    .innerJoin(decks, eq(cards.deckId, decks.id))
    .where(eq(cards.id, cardId))
    .get()
  const missing = () => new ApiError(404, 'That card does not exist', undefined, 'card_not_found')
  if (!row) throw missing()
  if (row.workspaceId === null) {
    if (principal.workspaceId !== null) throw missing()
    return
  }
  if (principal.via === 'api_key' && principal.workspaceId !== row.workspaceId) throw missing()
  try {
    requireWorkspaceMember(principal, row.workspaceId)
  } catch {
    throw missing()
  }
}
