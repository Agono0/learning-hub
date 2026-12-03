/**
 * The continue reading card on the home screen (spec 18/46 RSM-004).
 *
 * One document, the one opened most recently and not yet finished, so the card is a way back in rather than a
 * second library. A reader can put it away for the day, and focus mode puts it away for them: a card that
 * invites reading while the reader asked for quiet is the opposite of help.
 */
import type { RecentDocument } from './recent'

export interface ContinueCard {
  documentId: string
  title: string
  percent: number
  /** The words under the title, so progress is readable and not only a bar. */
  labelKey: string
}

export interface Dismissal {
  documentId: string
  /** Local day the card was put away, as YYYY-MM-DD. */
  day: string
}

/** The card to show, or null when there is nothing to continue. */
export function continueCard(
  list: readonly RecentDocument[],
  opts: {
    today: string
    dismissals?: readonly Dismissal[]
    focusMode?: boolean
    finishedIds?: readonly string[]
  },
): ContinueCard | null {
  if (opts.focusMode === true) return null
  const finished = new Set(opts.finishedIds ?? [])
  const dismissed = new Set(
    (opts.dismissals ?? []).filter((d) => d.day === opts.today).map((d) => d.documentId),
  )
  const candidate = [...list]
    .sort((a, b) => b.openedAt.localeCompare(a.openedAt))
    .find((doc) => !finished.has(doc.id) && !dismissed.has(doc.id))
  if (!candidate) return null
  return {
    documentId: candidate.id,
    title: candidate.title,
    percent: candidate.percent,
    labelKey: 'l6.reader.recent.progress',
  }
}

/** Putting the card away for today, which is a new dismissal each day rather than a permanent hide. */
export function dismissForToday(documentId: string, today: string): Dismissal {
  return { documentId, day: today }
}

export function isDismissedToday(
  dismissals: readonly Dismissal[],
  documentId: string,
  today: string,
): boolean {
  return dismissals.some((d) => d.documentId === documentId && d.day === today)
}

/** The card's own label, so it is announced as a card and not as loose text. */
export const CONTINUE_CARD_KEY = 'l6.reader.home.continue'
