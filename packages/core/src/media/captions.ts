/**
 * Captions and transcripts for authored media (spec 16.01 A11-003).
 *
 * Every audio or video item that ships with a course or deck carries a
 * caption track or a transcript. Publishing a lesson with an uncaptioned
 * video is refused, and the refusal lists each item by title. A transcript is
 * generated from the caption file, never from a separate summary, so the two
 * cannot disagree. Captions follow the language of the content; the interface
 * language only changes the control labels. A caption file with a gap longer
 * than five seconds or with overlapping cues fails validation with the cue
 * number. The caption toggle is per item and remembered per user.
 *
 * Pure: parsing and validation only.
 */

export const MAX_GAP_MS = 5_000

export interface Cue {
  /** 1-based, as shown in the editor and in an error. */
  index: number
  startMs: number
  endMs: number
  text: string
}

export type CaptionFormat = 'vtt' | 'srt'

const toMs = (stamp: string): number | null => {
  const m = /^(?:(\d+):)?(\d{1,2}):(\d{2})[.,](\d{3})$/.exec(stamp.trim())
  if (!m) return null
  const h = Number(m[1] ?? 0)
  return ((h * 60 + Number(m[2])) * 60 + Number(m[3])) * 1000 + Number(m[4])
}

/** Parses WebVTT or SRT into cues. A cue that cannot be read is returned with its index so it can be reported. */
export function parseCaptions(
  input: string,
  format: CaptionFormat,
): { cues: Cue[]; broken: number[] } {
  const body = input.replace(/\r\n/g, '\n').replace(/^WEBVTT[^\n]*\n+/, '')
  const blocks = body
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .filter((b) => b !== '')
  const cues: Cue[] = []
  const broken: number[] = []
  let index = 1
  for (const block of blocks) {
    const lines = block.split('\n')
    const timeLine = lines.find((l) => l.includes('-->'))
    if (!timeLine) {
      broken.push(index)
      index += 1
      continue
    }
    const [from = '', to = ''] = timeLine.split('-->').map((s) => s.trim().split(' ')[0] ?? '')
    const startMs = toMs(from)
    const endMs = toMs(to)
    const text = lines
      .slice(lines.indexOf(timeLine) + 1)
      .join('\n')
      .trim()
    if (startMs === null || endMs === null || endMs <= startMs) {
      broken.push(index)
      index += 1
      continue
    }
    cues.push({ index, startMs, endMs, text })
    index += 1
    void format
  }
  return { cues, broken }
}

export interface ValidationIssue {
  cue: number
  kind: 'gap' | 'overlap' | 'empty' | 'order'
  detail: string
}

/** A gap over five seconds, overlapping cues and an empty cue each fail with the cue number. */
export function validateCaptions(cues: readonly Cue[]): { ok: boolean; issues: ValidationIssue[] } {
  const issues: ValidationIssue[] = []
  const sorted = [...cues].sort((a, b) => a.startMs - b.startMs)
  for (let i = 0; i < sorted.length; i += 1) {
    const cue = sorted[i]!
    if (cue.text.trim() === '') issues.push({ cue: cue.index, kind: 'empty', detail: 'no text' })
    const next = sorted[i + 1]
    if (!next) continue
    if (next.startMs < cue.endMs)
      issues.push({ cue: cue.index, kind: 'overlap', detail: `overlaps cue ${next.index}` })
    else if (next.startMs - cue.endMs > MAX_GAP_MS)
      issues.push({
        cue: cue.index,
        kind: 'gap',
        detail: `${Math.round((next.startMs - cue.endMs) / 1000)}s gap`,
      })
  }
  if (cues.some((c, i) => i > 0 && c.index < cues[i - 1]!.index))
    issues.push({ cue: cues[0]!.index, kind: 'order', detail: 'cue numbers out of order' })
  return { ok: issues.length === 0, issues }
}

/** The transcript is built from the caption file, so the two can never disagree. */
export function transcriptFrom(cues: readonly Cue[]): string {
  return [...cues]
    .sort((a, b) => a.startMs - b.startMs)
    .map((c) => c.text.trim())
    .filter((t) => t !== '')
    .join('\n')
}

export interface MediaItem {
  id: string
  title: string
  kind: 'audio' | 'video'
  captionLangs: readonly string[]
}

export type PublishCheck = { ok: true } | { ok: false; refused: 'uncaptioned'; titles: string[] }

/** Publishing is refused when any item has no caption track, and the refusal names each item by title. */
export function checkPublish(items: readonly MediaItem[]): PublishCheck {
  const missing = items.filter((i) => i.captionLangs.length === 0).map((i) => i.title)
  return missing.length === 0
    ? { ok: true }
    : { ok: false, refused: 'uncaptioned', titles: missing }
}

/** The caption track is chosen by the content language; the interface language only changes control labels. */
export function captionTrackFor(item: MediaItem, contentLang: string): string | null {
  const base = contentLang.split('-')[0]!.toLowerCase()
  return (
    item.captionLangs.find((l) => l.toLowerCase() === contentLang.toLowerCase()) ??
    item.captionLangs.find((l) => l.toLowerCase().startsWith(base)) ??
    null
  )
}

/** The toggle is per item and remembered per user. */
export function captionToggleKey(userId: string, mediaId: string): string {
  return `captions:${userId}:${mediaId}`
}

export function captionsOn(
  stored: Readonly<Record<string, boolean>>,
  userId: string,
  mediaId: string,
  fallback = true,
): boolean {
  return stored[captionToggleKey(userId, mediaId)] ?? fallback
}
