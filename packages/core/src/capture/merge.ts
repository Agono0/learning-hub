/**
 * CRL-004: two devices clipping the same page within ten minutes make one item. Tags are added, the
 * first body is kept, a differing second body is appended as a quoted block, a second note becomes a
 * comment, and the merge is reversible for 24 hours (spec 17.08).
 */
export const MERGE_WINDOW_MS = 10 * 60 * 1000
export const MERGE_UNDO_MS = 24 * 60 * 60 * 1000
const HOUR_MS = 60 * 60 * 1000

export interface CaptureVersion {
  itemId: string
  url: string
  body: string
  tags: string[]
  note: string | null
  capturedAt: number
  source: string
}

export interface MergedCapture {
  body: string
  quoted: string | null
  tags: string[]
  sources: string[]
  comments: string[]
}

/** Rules 1 and 2: same URL, both inside the window measured from the first capture. */
export function canMerge(
  first: CaptureVersion,
  second: CaptureVersion,
  serverNow: number,
): boolean {
  if (first.url !== second.url) return false
  return (
    second.capturedAt - first.capturedAt <= MERGE_WINDOW_MS &&
    serverNow - first.capturedAt <= MERGE_WINDOW_MS
  )
}

export function mergeCaptures(
  first: CaptureVersion,
  second: CaptureVersion,
): { merged: MergedCapture; mergedFrom: number } {
  const differing = first.body.trim() !== second.body.trim()
  const tags = [...first.tags]
  for (const tag of second.tags) if (!tags.includes(tag)) tags.push(tag)
  const sources = [first.source]
  if (!sources.includes(second.source)) sources.push(second.source)
  return {
    merged: {
      body: first.body,
      quoted: differing ? second.body : null,
      tags,
      sources,
      comments: second.note === null ? [] : [second.note],
    },
    mergedFrom: 2,
  }
}

/**
 * Rule 2: the kept body with the second body appended as a quoted block, when the two differ.
 *
 * A blockquote keeps the second device's words visible without pretending they were the first
 * device's, and it is the shape a reader of the item already understands from a forwarded reply.
 */
export function mergedBody(merged: MergedCapture): string {
  if (merged.quoted === null) return merged.body
  const quoted = merged.quoted
    .split('\n')
    .map((line) => (line.length === 0 ? '>' : `> ${line}`))
    .join('\n')
  return `${merged.body}\n\n${quoted}`
}

export interface MergeLogEntry {
  keptItemId: string
  mergedItemId: string
  mergedAt: number
  original: CaptureVersion
}

/** Rule 5: the merge can be undone from the item menu for 24 hours. */
export function undoMerge(
  log: MergeLogEntry,
  now: number,
): {
  restored: CaptureVersion | null
  withinWindow: boolean
  template: string
  params: { hours: number }
} {
  const withinWindow = now - log.mergedAt <= MERGE_UNDO_MS
  return {
    restored: withinWindow ? log.original : null,
    withinWindow,
    template: 'capture.reliability.mergeUndo',
    params: { hours: MERGE_UNDO_MS / HOUR_MS },
  }
}

export function mergeNotice(): { template: string; quiet: true } {
  return { template: 'capture.reliability.mergedFromOtherDevice', quiet: true }
}
