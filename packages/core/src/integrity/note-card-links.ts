/**
 * The note ↔ card link, when one side has been deleted (spec 22.9 REL-1001, applied to the two
 * relations this pair keeps without a foreign key).
 *
 * A card made from a note bullet records the note it came from (`cards.note_id`) and the bullet it
 * came from (`cards.bullet_id`); the bullet records the card it became (`note_bullets.card_id`).
 * None of the three columns is a foreign key, and neither delete path clears the other side:
 * deleting a note removes its bullets and the note row and leaves every card that names them, and
 * deleting a card (alone, or with its deck) leaves every bullet that still shows "card #N". What
 * the person keeps is a link that opens nothing: the notes screen prints a card chip for a card
 * that is gone, and the graph draws a card with no note behind it.
 *
 * The module is pure. It turns the ids a bounded read found into the plan a repair applies, keeps
 * the plan capped, and states in the record what each action clears. Clearing a dead pointer is
 * the only repair: the row itself is the person's data and stays.
 */

/** The most ids one check reports, so a repair is a step and not a mass edit (REL-1004 rule 2). */
export const NOTE_CARD_LINK_LIMIT = 200

export interface NoteCardLinkFindings {
  /** Cards whose `note_id` names no note row. */
  readonly cardsWithoutNote: readonly number[]
  /** Cards whose `bullet_id` names no note-bullet row. */
  readonly cardsWithoutBullet: readonly number[]
  /** Note bullets whose `card_id` names no card row. */
  readonly bulletsWithoutCard: readonly number[]
  /**
   * A read stopped at the limit. The counts are then floors, not totals, and the screen says so
   * rather than reporting a calm number it did not measure (REL-1001 rule 6).
   */
  readonly reachedLimit: boolean
}

export const EMPTY_NOTE_CARD_LINKS: NoteCardLinkFindings = {
  cardsWithoutNote: [],
  cardsWithoutBullet: [],
  bulletsWithoutCard: [],
  reachedLimit: false,
}

export interface NoteCardLinkSummary {
  /** Distinct cards that name a deleted note or bullet, so one card counts once. */
  readonly cards: number
  readonly bullets: number
  readonly total: number
  readonly reachedLimit: boolean
}

export function summarizeNoteCardLinks(findings: NoteCardLinkFindings): NoteCardLinkSummary {
  const cards = new Set<number>([...findings.cardsWithoutNote, ...findings.cardsWithoutBullet])
  const bullets = new Set<number>(findings.bulletsWithoutCard)
  return {
    cards: cards.size,
    bullets: bullets.size,
    total: cards.size + bullets.size,
    reachedLimit: findings.reachedLimit,
  }
}

export interface NoteCardLinkRepairPlan {
  /** Cards whose note and bullet columns are cleared together: the link is broken either way. */
  readonly cardIds: readonly number[]
  readonly bulletIds: readonly number[]
  /** Actions the cap left for a later run, stated so the screen does not imply it is done. */
  readonly deferred: number
  /** One line per action, for the record a person reads. Ids only, never content. */
  readonly record: readonly string[]
}

/**
 * Plan the repair. Both card columns go null together because a card that names a deleted note
 * almost always names a deleted bullet too (the bullet lived in that note), and clearing one and
 * keeping the other would leave the same broken link half alive.
 */
export function planNoteCardLinkRepair(
  findings: NoteCardLinkFindings,
  limit: number = NOTE_CARD_LINK_LIMIT,
): NoteCardLinkRepairPlan {
  const cards = new Set<number>([...findings.cardsWithoutNote, ...findings.cardsWithoutBullet])
  const bullets = new Set<number>(findings.bulletsWithoutCard)
  const cardIds = [...cards].sort((a, b) => a - b)
  const bulletIds = [...bullets].sort((a, b) => a - b)
  const cap = Math.max(0, Math.floor(limit))
  const keptCards = cardIds.slice(0, cap)
  const keptBullets = bulletIds.slice(0, Math.max(0, cap - keptCards.length))
  const deferred = cardIds.length - keptCards.length + (bulletIds.length - keptBullets.length)
  return {
    cardIds: keptCards,
    bulletIds: keptBullets,
    deferred,
    record: [
      ...keptCards.map((id) => `clear cards#${id}: its note or bullet no longer exists`),
      ...keptBullets.map((id) => `clear note_bullets#${id}: its card no longer exists`),
    ],
  }
}
