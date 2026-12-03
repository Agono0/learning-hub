/**
 * Sharing into a deck, a course or the inbox (spec 17.03, SHR-007).
 *
 * The chips are the last three decks and the last three courses, because a share is usually going
 * where the last few went. What a destination creates depends on the destination: a deck gets a note
 * attached to it, not a card, unless the person asked for a card; a course lesson gets a resource
 * with a title. A deck the person cannot write to is shown disabled with the reason rather than
 * hidden, so the absence is explained.
 */

export type ShareDestinationKind = 'inbox' | 'deck' | 'course'

export interface DestinationChip {
  id: string
  kind: ShareDestinationKind
  name: string
  writable: boolean
  /** Why the chip is disabled, in a message key, or null when it can be used. */
  disabledReason: string | null
}

export const DESTINATION_CHIP_LIMIT = 3

/** The last three decks and the last three courses, in the order they were last used. */
export function destinationChips(
  decks: { id: string; name: string; writable: boolean }[],
  courses: { id: string; name: string; writable: boolean }[],
): DestinationChip[] {
  const chip =
    (kind: ShareDestinationKind) =>
    (entry: { id: string; name: string; writable: boolean }): DestinationChip => ({
      id: entry.id,
      kind,
      name: entry.name,
      writable: entry.writable,
      disabledReason: entry.writable ? null : 'capture.share.destination.readOnly',
    })
  return [
    ...decks.slice(0, DESTINATION_CHIP_LIMIT).map(chip('deck')),
    ...courses.slice(0, DESTINATION_CHIP_LIMIT).map(chip('course')),
  ]
}

/** What a destination creates. A deck gets a note unless a card was asked for; a course gets a resource. */
export function destinationEffect(
  kind: ShareDestinationKind,
  makeCard: boolean,
): { creates: 'note' | 'card' | 'resource' | 'inbox-item'; attached: boolean } {
  if (kind === 'deck')
    return makeCard ? { creates: 'card', attached: true } : { creates: 'note', attached: true }
  if (kind === 'course') return { creates: 'resource', attached: true }
  return { creates: 'inbox-item', attached: false }
}

/**
 * A choice is remembered for the source app after the person picks the same target twice (rule 5).
 * One pick is a coincidence; two is a habit.
 */
export function rememberChoice(
  history: { sourceApp: string; targetId: string }[],
  sourceApp: string,
  targetId: string,
): { remembered: boolean; targetId: string | null } {
  const picks = history.filter((entry) => entry.sourceApp === sourceApp)
  const same = picks.filter((entry) => entry.targetId === targetId).length
  if (same >= 1) return { remembered: true, targetId }
  return { remembered: false, targetId: null }
}

/** A disabled chip still explains itself when tapped (rule 4). */
export function chipTap(chip: DestinationChip): { opens: boolean; template: string | null } {
  if (!chip.writable)
    return { opens: false, template: chip.disabledReason ?? 'capture.share.destination.readOnly' }
  return { opens: true, template: null }
}
