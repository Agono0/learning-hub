/**
 * OTL-006: how much of each section has been read, as a share of its words.
 *
 * Progress is computed from the reading position and the section offsets, so it
 * is a reading measure and not a completion tick. It can be hidden, it is not
 * offered for ink pages (a page of handwriting has no word offsets), and it can
 * be reset.
 */
import type { OutlineEntry } from './types'

export interface SectionProgress {
  id: string
  title: string
  /** 0 to 100. */
  percent: number
}

export interface ProgressOptions {
  /** OTL-006 rule 2: the reader can hide the bar. */
  hidden?: boolean
  /** OTL-006 rule 3: ink pages have no word offsets, so there is no share to show. */
  kind?: 'text' | 'ink'
}

function flatten(entries: OutlineEntry[]): OutlineEntry[] {
  const out: OutlineEntry[] = []
  const walk = (list: OutlineEntry[]) => {
    for (const entry of list) {
      out.push(entry)
      walk(entry.children)
    }
  }
  walk(entries)
  return out
}

export function sectionProgress(
  entries: OutlineEntry[],
  positionWord: number,
  options: ProgressOptions = {},
): SectionProgress[] | null {
  if (options.hidden) return null
  if (options.kind === 'ink') return null
  const flat = flatten(entries)
  const at = Number.isFinite(positionWord) ? Math.max(0, positionWord) : 0
  return flat.map((entry, index) => {
    const from = entry.wordStart ?? 0
    const next = flat[index + 1]?.wordStart
    const to = next ?? Number.POSITIVE_INFINITY
    const percent =
      at <= from
        ? 0
        : Number.isFinite(to)
          ? Math.min(100, ((at - from) / Math.max(1, to - from)) * 100)
          : 100
    return { id: entry.id, title: entry.title, percent: Math.round(percent) }
  })
}

/** OTL-006 rule 5: resetting forgets the share, not the reader's notes. */
export function resetProgress(entries: OutlineEntry[]): SectionProgress[] {
  return flatten(entries).map((entry) => ({ id: entry.id, title: entry.title, percent: 0 }))
}
