/**
 * A card's content history (spec 10.106 CVH-001, CVH-002).
 *
 * A version records what the card said, in which format, who changed it and why: never scheduling
 * state, because the history answers "what did this card say" and the memory state belongs to the
 * review log. The list is capped per card at a number the view names, oldest dropping off.
 *
 * Sources are words the view can say out loud: an `edit` is a person retyping, a `bulk` run is
 * find-and-replace, a `restore` is the history's own rewind (recorded, never hidden) and a
 * `channel` version arrived from a publisher.
 */
export const VERSION_CAP = 20

export type VersionSource = 'edit' | 'bulk' | 'restore' | 'channel'

export interface ContentVersion {
  id?: number
  cardId: number
  author: string | null
  content: unknown
  format: string
  source: VersionSource
  createdAt: string
}

/** True when the save actually changes what the card says or its format. */
export function contentChanged(
  before: { content: unknown; type: string },
  after: { content: unknown; type: string },
): boolean {
  return (
    before.type !== after.type || JSON.stringify(before.content) !== JSON.stringify(after.content)
  )
}

/** Keep the newest `cap` versions, oldest dropping off, so the cap is real and stated. */
export function trimVersions<T extends { createdAt: string }>(
  versions: T[],
  cap = VERSION_CAP,
): T[] {
  if (versions.length <= cap) return versions
  return [...versions].sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)).slice(0, cap)
}

/** The id a version's source is named by in the copy; the view localises each one. */
export function versionSourceKey(source: VersionSource): string {
  return `l11b.versions.source.${source}`
}
