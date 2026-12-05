/**
 * Sharing reading parts as a plan (spec 18/61 TKN-007).
 *
 * What leaves the reader is the plan: part names, page ranges and dates. Summaries, highlights and notes stay behind,
 * because a plan is something you send to a class or a colleague and a note is something you wrote for yourself. The
 * export is plain text so it can be pasted anywhere, and the file names carry the page ranges so three parts arriving
 * in someone's downloads folder are three files you can tell apart.
 */

import type { PageRange } from './split'
import type { PartGoal } from './schedule'

/** A note a reader wrote on a part. Private notes never leave the device. */
export interface PlanNote {
  id: string
  text: string
  private: boolean
}

export interface PlanOptions {
  title: string
  goals?: readonly PartGoal[]
  /** The day the plan starts, shown as a line so a reader knows what the dates are relative to. */
  startDay?: string
  /** Notes to append beside their parts. Private notes are skipped; with none given the plan is unchanged. */
  notes?: readonly PlanNote[]
}

function pageLabel(part: PageRange): string {
  return part.start === part.end ? `p. ${part.start}` : `pp. ${part.start}-${part.end}`
}

/**
 * The plan as text: a title, one line per part with its pages and its day when there is one, and nothing else. No
 * summary, no highlight, no note.
 */
export function planText(parts: readonly PageRange[], options: PlanOptions): string {
  const lines = [options.title]
  if (options.startDay) lines.push(options.startDay)
  for (const part of parts) {
    const goal = options.goals?.find((item) => item.id === part.id)
    const base = goal
      ? `${part.name} — ${pageLabel(part)} — ${goal.dayKey}`
      : `${part.name} — ${pageLabel(part)}`
    const note = options.notes?.find((item) => item.id === part.id && !item.private)
    const text = note?.text?.trim() ?? ''
    lines.push(text === '' ? base : `${base} — ${text}`)
  }
  return lines.join('\n')
}

export interface ExportedFile {
  filename: string
  content: string
}

/** A file name that keeps the part name and its pages, with the characters a file system refuses removed. */
export function partFilename(part: PageRange, extension = 'md'): string {
  const safe =
    part.name
      .replace(/[\\/:*?"<>|]/g, '-')
      .replace(/\s+/g, ' ')
      .trim() || 'part'
  return `${safe} (${pageLabel(part)}).${extension}`
}

/**
 * One file per part, in part order, each holding that part's heading and pages. The plan text is the index; these are
 * the pieces someone can work through one at a time.
 */
export function exportFiles(
  parts: readonly PageRange[],
  options: PlanOptions & { extension?: string } = { title: 'Reading plan' },
): ExportedFile[] {
  return parts.map((part) => {
    const goal = options.goals?.find((item) => item.id === part.id)
    const lines = [`# ${part.name}`, pageLabel(part)]
    if (goal) lines.push(goal.dayKey)
    return { filename: partFilename(part, options.extension ?? 'md'), content: lines.join('\n') }
  })
}

/** The preview a share sheet shows before anything leaves: the text, and the count of files it would make. */
export function sharePreview(
  parts: readonly PageRange[],
  options: PlanOptions,
): { text: string; fileCount: number; names: string[] } {
  return {
    text: planText(parts, options),
    fileCount: parts.length,
    names: parts.map((part) => partFilename(part)),
  }
}
