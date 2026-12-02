/**
 * Continue reading card on home (spec 18.46 RSM-004). One document, the most recent, and it stays quiet.
 */

import type { RecentEntry } from './recent'

export interface ContinueOptions {
  /** Reader's local day; a dismissal lasts for that day only. */
  todayKey: string
  /** Day this card was dismissed on, if it was. */
  dismissedOn?: string
  /** Rule 3: focus mode means the card does not appear at all. */
  focusMode: boolean
  finishedDocIds?: readonly string[]
}

export interface ContinueCard {
  docId: string
  title: string
  percent: number
  /** Rule 5: the progress is also text, never the bar alone. */
  textAlternative: { key: string; params: Record<string, string> }
}

/** Rules 1, 2, 3 and 5. Finished documents (RSM-005 rule 2) never reach this card. */
export function continueCard(
  recent: readonly RecentEntry[],
  options: ContinueOptions,
): ContinueCard | null {
  if (options.focusMode) return null
  if (options.dismissedOn === options.todayKey) return null
  const finished = new Set(options.finishedDocIds ?? [])
  const pick = [...recent]
    .filter((e) => !finished.has(e.docId))
    .sort((a, b) => b.openedAt - a.openedAt)[0]
  if (!pick) return null
  return {
    docId: pick.docId,
    title: pick.title,
    percent: pick.percent,
    textAlternative: {
      key: 'l6v.resume.continue',
      params: { title: pick.title, percent: String(Math.round(pick.percent)) },
    },
  }
}
