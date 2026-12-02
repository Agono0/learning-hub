/**
 * RSM-004: one continue card on the home screen: the most recent unfinished
 * document, dismissible for the day, with a text alternative for the bar.
 */
import type { RecentEntry } from './recent'

export interface ContinueCard {
  docId: string
  title: string
  percent: number
  label: { key: 'resume.progress'; params: { percent: number } }
}

export interface HomeState {
  /** The day the card was dismissed, as `YYYY-MM-DD`. */
  dismissedOn?: string
}

export function continueCard(
  recent: RecentEntry[],
  finished: Set<string>,
  state: HomeState,
  todayKey: string,
  options: { focusMode?: boolean } = {},
): ContinueCard | null {
  // RSM-004 rule 3: in focus mode the home screen shows no cards at all.
  if (options.focusMode) return null
  if (state.dismissedOn === todayKey) return null
  // The most recent document that is not finished, not merely the most recent.
  const next = recent.find((entry) => !finished.has(entry.docId))
  if (!next) return null
  return {
    docId: next.docId,
    title: next.title,
    percent: next.percent,
    label: { key: 'resume.progress', params: { percent: Math.round(next.percent) } },
  }
}

/** Dismissing lasts the day, not forever. */
export function dismissForToday(todayKey: string): HomeState {
  return { dismissedOn: todayKey }
}

export function isDismissed(state: HomeState, todayKey: string): boolean {
  return state.dismissedOn === todayKey
}
