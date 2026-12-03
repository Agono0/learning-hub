/**
 * Part completion (spec 18/61 TKN-003).
 *
 * A part can be finished by the reader pressing done or by reading to its last page, and the record says which
 * happened, because "I read it" and "I was carried past it" are different claims about the same part. Undo clears the
 * record for one part and leaves the rest alone. When two devices disagree the later change wins for the whole part:
 * a completion is one fact, and merging halves of it would invent a state neither device ever had.
 */

import { partAt, type PageRange } from './split'

export type DoneSource = 'manual' | 'auto'

export interface PartDone {
  id: string
  /** When the part was marked done, ISO instant, or null when it is not done. */
  doneAt: string | null
  source: DoneSource | null
  /**
   * When the record last changed, including when it was undone. Without this an undo has no time of its own and a
   * merge cannot tell it from "never done", which is how an undo gets silently reversed by the other device.
   */
  updatedAt: string | null
}

export function emptyDone(parts: readonly PageRange[]): PartDone[] {
  return parts.map((part) => ({ id: part.id, doneAt: null, source: null, updatedAt: null }))
}

/** Marks a part done. Marking an already done part again updates the source and the time, never duplicates it. */
export function markDone(
  list: readonly PartDone[],
  id: string,
  source: DoneSource,
  at: Date,
): PartDone[] {
  return list.map((entry) =>
    entry.id === id
      ? { id: entry.id, doneAt: at.toISOString(), source, updatedAt: at.toISOString() }
      : entry,
  )
}

/** Undo clears one part, stamps the change so a merge can order it, and touches nothing else. */
export function undoDone(list: readonly PartDone[], id: string, at: Date = new Date()): PartDone[] {
  return list.map((entry) =>
    entry.id === id
      ? { id: entry.id, doneAt: null, source: null, updatedAt: at.toISOString() }
      : entry,
  )
}

/**
 * Reading past a part's last page marks it done by itself. A part the reader marked done by hand keeps its manual
 * record: the automatic pass does not overwrite a claim the reader made deliberately.
 */
export function autoComplete(
  parts: readonly PageRange[],
  page: number,
  list: readonly PartDone[],
  at: Date,
): PartDone[] {
  let next = [...list]
  for (const part of parts) {
    if (page < part.end) continue
    const entry = next.find((item) => item.id === part.id)
    if (!entry || entry.doneAt !== null) continue
    next = markDone(next, part.id, 'auto', at)
  }
  return next
}

export type PartState = 'done' | 'started' | 'notStarted'

export function partState(part: PageRange, page: number, list: readonly PartDone[]): PartState {
  const entry = list.find((item) => item.id === part.id)
  if (entry?.doneAt) return 'done'
  if (page >= part.start) return 'started'
  return 'notStarted'
}

/** The label a part row shows, so the list and the reader never word the same state two ways. */
export function stateKey(state: PartState, source: DoneSource | null = null): string {
  if (state === 'done') return source === 'auto' ? 'l6.chunks.doneAuto' : 'l6.chunks.done'
  return state === 'started' ? 'l6.chunks.started' : 'l6.chunks.notStarted'
}

/**
 * Two devices, one part: the later change wins. A part done on one device at 10:00 and undone on the other at 10:05
 * ends undone, which is the only reading that matches what the reader last did.
 */
export function mergeDone(local: readonly PartDone[], remote: readonly PartDone[]): PartDone[] {
  const ids = new Set([...local.map((entry) => entry.id), ...remote.map((entry) => entry.id)])
  const out: PartDone[] = []
  for (const id of ids) {
    const a = local.find((entry) => entry.id === id)
    const b = remote.find((entry) => entry.id === id)
    if (!a) out.push(b!)
    else if (!b) out.push(a)
    else {
      const aTime = a.updatedAt ?? a.doneAt ?? ''
      const bTime = b.updatedAt ?? b.doneAt ?? ''
      out.push(bTime > aTime ? b : a)
    }
  }
  return out
}

/** The part a reader is in, or the first one not done when the page sits between parts. */
export function currentPart(
  parts: readonly PageRange[],
  page: number,
  list: readonly PartDone[],
): PageRange | null {
  return (
    partAt(parts, page) ??
    parts.find((part) => !list.find((entry) => entry.id === part.id)?.doneAt) ??
    null
  )
}

/** How much of the reading is finished, for the list header: parts done, of parts, as a percent. */
export function completion(
  parts: readonly PageRange[],
  list: readonly PartDone[],
  page: number,
): { done: number; total: number; percent: number } {
  const done = parts.filter((part) => partState(part, page, list) === 'done').length
  const total = parts.length
  return { done, total, percent: total === 0 ? 0 : (done / total) * 100 }
}
