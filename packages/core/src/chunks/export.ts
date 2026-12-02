/**
 * Exporting parts (spec 18.61 TKN-001 rule 5 and TKN-007).
 *
 * A part exports as its own file, named from the part's name and its pages, so
 * the file order matches the reading order and a reader who only wants part B
 * can find it. The shared plan is text for another person, and a private note
 * is left out of it: the note belongs to the reader, not to the plan.
 */

import type { PartRange } from './split'
import type { PartNote } from './summary'
import type { PartSchedule } from './schedule'

export interface PartFile {
  partId: string
  name: string
}

/** TKN-008 case 8: three files named from the part names plus page ranges, in order. */
export function exportPartFiles(parts: PartRange[]): PartFile[] {
  return [...parts]
    .sort((a, b) => a.start - b.start || a.end - b.end)
    .map((part) => ({ partId: part.id, name: `${part.name} p${part.start}-${part.end}` }))
}

export interface PlanOptions {
  /** Rule 2 of TKN-002: the dates the parts are spread over, when the plan has them. */
  includeDates?: boolean
}

/**
 * TKN-007: the plan text another person can follow. It carries names, pages,
 * dates and the notes the reader made public, and nothing else.
 */
export function planText(
  parts: PartRange[],
  schedule: PartSchedule[],
  notes: PartNote[],
  opts: PlanOptions = {},
): string {
  const includeDates = opts.includeDates ?? true
  return [...parts]
    .sort((a, b) => a.start - b.start || a.end - b.end)
    .map((part) => {
      const lines = [`${part.name}: pages ${part.start}-${part.end}`]
      const day = schedule.find((entry) => entry.partId === part.id)?.day
      if (includeDates && day) lines.push(day)
      const note = notes.find((entry) => entry.partId === part.id && !entry.private)
      const text = note?.text.trim() ?? ''
      if (text !== '') lines.push(text)
      return lines.join(' - ')
    })
    .join('\n')
}

/** Rule 4: the preview is the same text the export writes, so the reader reviews what will be shared. */
export function planPreview(plan: string): { text: string; lines: number } {
  return { text: plan, lines: plan === '' ? 0 : plan.split('\n').length }
}
