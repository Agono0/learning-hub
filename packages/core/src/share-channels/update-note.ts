/**
 * A publisher's update note (spec 10.112 UPN-001).
 *
 * One line, plain text, length-capped: a label for a diff, not a newsletter. It is optional, because
 * a quiet publisher is not an error and the counts already say what changed. It carries no links,
 * because a link channel into every subscriber's deck log is an abuse surface the report queue cannot
 * watch. And it is immutable once published: a correction is a new update with its own note, because
 * a change log whose entries change is not a log.
 */

export const MAX_UPDATE_NOTE_LENGTH = 140

/** A link-shaped token, refused rather than stripped silently, so the publisher rewrites the note. */
const LINK = /(https?:\/\/|www\.|\b[a-z0-9-]+\.(?:com|net|org|io|ly|co|me)\b)/i

export type NoteResult =
  { ok: true; note: string | null } | { ok: false; error: 'too-long' | 'has-link' }

/**
 * The note as it will ride the manifest: trimmed to one line, capped, and refused when it carries a
 * link (UPN-001.1, UPN-001.3). An empty note is `null`, which is the honest "no note".
 */
export function prepareUpdateNote(raw: string | null | undefined): NoteResult {
  if (raw == null) return { ok: true, note: null }
  const oneLine = raw.replace(/\s+/g, ' ').trim()
  if (oneLine === '') return { ok: true, note: null }
  if (LINK.test(oneLine)) return { ok: false, error: 'has-link' }
  if (oneLine.length > MAX_UPDATE_NOTE_LENGTH) return { ok: false, error: 'too-long' }
  return { ok: true, note: oneLine }
}

export interface UpdateCounts {
  added: number
  changed: number
  removed: number
}

/**
 * The line a subscriber's log shows: the publisher's words when there are any, and the counts
 * otherwise, because counts are fact and a missing note is not an error (UPN-001.2).
 */
export function updateLogLine(note: string | null | undefined, counts: UpdateCounts): string {
  const countsLine = `${counts.added} added, ${counts.changed} changed, ${counts.removed} removed`
  const words = note?.trim()
  return words ? `${words} (${countsLine})` : `The publisher updated this deck: ${countsLine}`
}

/**
 * A published note never changes (UPN-001.4): the writer refuses to replace one, and a correction is
 * a new version carrying its own note.
 */
export function noteIsImmutable(existing: string | null | undefined, next: string | null): boolean {
  return (existing ?? null) === next
}
