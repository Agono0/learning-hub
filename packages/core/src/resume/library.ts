/**
 * The resume shelf on /bookmarks (unit T7): documents the reader has open, where each one was
 * left, what is finished, and the reading history. A composition of the resume rules over one
 * plain state value that the panel keeps in storage.
 */
import {
  farAheadPrompt,
  resumePoint,
  shouldSavePosition,
  startWordFor,
  type ResumePoint,
} from './basic'
import {
  mergePositions,
  newestQueued,
  rememberChoice,
  rememberedChoice,
  type DevicePosition,
  type MergeResult,
} from './conflict'
import { markFinished, reopen, showsInContinue } from './finish'
import {
  clearHistory,
  exportHistory,
  historyEnabled,
  recordHistory,
  searchHistory,
  type HistoryEntry,
} from './history'
import { continueCard, dismissForToday, type ContinueCard, type Dismissal } from './home'
import { inkResumeFor, type InkResume } from './ink'
import { progressPercent, recordOpen, removeRecent, togglePin, type RecentDocument } from './recent'

export interface ResumeShelf {
  recent: RecentDocument[]
  finishedIds: string[]
  dismissals: Dismissal[]
  history: HistoryEntry[]
  historyOn: boolean
  /** Positions saved offline per document, newest last. */
  queued: Record<string, DevicePosition[]>
  ink: Partial<InkResume> | null
  /** The device a reader chose per document, so the same question is not asked on every open. */
  choices: Record<string, string>
}

export const EMPTY_SHELF: ResumeShelf = {
  recent: [],
  finishedIds: [],
  dismissals: [],
  history: [],
  historyOn: true,
  queued: {},
  ink: null,
  choices: {},
}

/** Parses what storage returned, refusing anything that is not a shelf. */
export function readShelf(raw: unknown): ResumeShelf {
  if (typeof raw !== 'object' || raw === null) return { ...EMPTY_SHELF }
  const r = raw as Partial<ResumeShelf>
  return {
    recent: Array.isArray(r.recent) ? r.recent : [],
    finishedIds: Array.isArray(r.finishedIds) ? r.finishedIds : [],
    dismissals: Array.isArray(r.dismissals) ? r.dismissals : [],
    history: Array.isArray(r.history) ? r.history : [],
    historyOn: historyEnabled(r.historyOn),
    queued: typeof r.queued === 'object' && r.queued !== null ? r.queued : {},
    ink: r.ink ?? null,
    choices: typeof r.choices === 'object' && r.choices !== null ? r.choices : {},
  }
}

/** Opening a document records it as recent and, when history is on, in the history. */
export function openDocument(shelf: ResumeShelf, doc: RecentDocument, at: string): ResumeShelf {
  return {
    ...shelf,
    recent: recordOpen(shelf.recent, { ...doc, openedAt: at }),
    history: recordHistory(
      shelf.history,
      { id: doc.id, title: doc.title, openedAt: at },
      shelf.historyOn,
    ),
  }
}

export function setFinished(
  shelf: ResumeShelf,
  id: string,
  finished: boolean,
  at: string,
): ResumeShelf {
  const doc = shelf.recent.find((d) => d.id === id)
  if (!doc) return shelf
  const next = finished
    ? markFinished({ percent: doc.percent, finished: false }, at)
    : reopen({ percent: doc.percent, finished: true })
  const ids = shelf.finishedIds.filter((x) => x !== id)
  return { ...shelf, finishedIds: next.finished ? [...ids, id] : ids }
}

export function pinToggle(shelf: ResumeShelf, id: string): ResumeShelf {
  return { ...shelf, recent: togglePin(shelf.recent, id) }
}

export function dropRecent(shelf: ResumeShelf, id: string): ResumeShelf {
  return { ...shelf, recent: removeRecent(shelf.recent, id) }
}

export function dismissCard(shelf: ResumeShelf, id: string, today: string): ResumeShelf {
  return { ...shelf, dismissals: [...shelf.dismissals, dismissForToday(id, today)] }
}

export function continueFor(
  shelf: ResumeShelf,
  today: string,
  focusMode: boolean,
): ContinueCard | null {
  return continueCard(shelf.recent, {
    today,
    dismissals: shelf.dismissals,
    focusMode,
    finishedIds: shelf.finishedIds,
  })
}

export function onContinueShelf(shelf: ResumeShelf, id: string): boolean {
  const doc = shelf.recent.find((d) => d.id === id)
  if (!doc) return false
  return showsInContinue({ percent: doc.percent, finished: shelf.finishedIds.includes(id) })
}

export function historyView(shelf: ResumeShelf, query: string): HistoryEntry[] {
  return searchHistory(shelf.history, query)
}

export function historyText(shelf: ResumeShelf): string {
  return exportHistory(shelf.history)
}

export function wipeHistory(shelf: ResumeShelf): ResumeShelf {
  return { ...shelf, history: clearHistory() }
}

export function setHistoryOn(shelf: ResumeShelf, on: boolean): ResumeShelf {
  return { ...shelf, historyOn: on }
}

export function queueSave(shelf: ResumeShelf, id: string, save: DevicePosition): ResumeShelf {
  return { ...shelf, queued: { ...shelf.queued, [id]: [...(shelf.queued[id] ?? []), save] } }
}

export interface ResumeOpening {
  point: ResumePoint
  merge: MergeResult | null
  label: number
}

/**
 * Where a document opens: the newest queued save of this device against another device's
 * position (newest wins, a far-behind newer one asks), then the anchor or the percentage.
 */
export function openingFor(
  shelf: ResumeShelf,
  id: string,
  text: string,
  anchor: Parameters<typeof resumePoint>[0]['anchor'],
  other: DevicePosition | null,
): ResumeOpening | null {
  const doc = shelf.recent.find((d) => d.id === id)
  if (!doc) return null
  const queued = newestQueued(shelf.queued[id] ?? [])
  const local: DevicePosition = queued ?? {
    deviceId: 'this-device',
    percent: doc.percent,
    updatedAt: doc.openedAt,
  }
  const merge = other ? mergePositions(local, other) : null
  const percent = merge ? merge.percent : local.percent
  const point = resumePoint({ percent, anchor, text })
  return { point, merge, label: progressPercent(point.percent) }
}

export function inkOpening(shelf: ResumeShelf): InkResume {
  return inkResumeFor(shelf.ink)
}

/** The reader's answer to the two-places question, remembered for that document. */
export function chooseDevice(shelf: ResumeShelf, id: string, deviceId: string): ResumeShelf {
  return { ...shelf, choices: rememberChoice(shelf.choices, id, deviceId) }
}

export function chosenDevice(shelf: ResumeShelf, id: string): string | null {
  return rememberedChoice(shelf.choices, id)
}

/** Whether the panel should write a moved position now: only when the reader has stopped. */
export function savePositionNow(idleMs: number, scrolling: boolean): boolean {
  return shouldSavePosition(idleMs, scrolling)
}

/** Whether another device is far enough ahead to ask rather than jump. */
export function otherFarAhead(localPercent: number, otherPercent: number): boolean {
  return farAheadPrompt(localPercent, otherPercent)
}

/** The word a percentage opens at in a text of this many words. */
export function openingWord(percent: number, totalWords: number): number {
  return startWordFor(percent, totalWords)
}

/** Records where a document now stands. */
export function setPercent(shelf: ResumeShelf, id: string, percent: number): ResumeShelf {
  return {
    ...shelf,
    recent: shelf.recent.map((d) => (d.id === id ? { ...d, percent } : d)),
  }
}

export function setInk(shelf: ResumeShelf, ink: Partial<InkResume>): ResumeShelf {
  return { ...shelf, ink }
}
