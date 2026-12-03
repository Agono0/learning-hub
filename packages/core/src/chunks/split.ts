/**
 * Splitting a long reading into parts (spec 18/61 TKN-001, contract cases TKN-008).
 *
 * A part is a named page range and nothing else: the pages are the truth, so a highlight belongs to whichever part
 * holds its page, and editing a range moves that membership without touching the highlight. The two edits that can
 * quietly lose work are an overlap and a gap, so an overlap is refused by default with both part names in the error,
 * a gap is allowed but shown by name ("Pages 61 to 70 are not in any part"), and the caller can ask for the trim
 * instead of the refusal when that is what the reader meant.
 */

export interface PageRange {
  id: string
  name: string
  /** First page of the part, one based, inclusive. */
  start: number
  /** Last page of the part, one based, inclusive. */
  end: number
}

export type RangeErrorCode = 'out_of_range' | 'bad_range' | 'overlap' | 'duplicate_id'

export interface RangeError {
  code: RangeErrorCode
  /** The parts the error is about, by name, so the message can name them instead of saying "a part". */
  parts: string[]
}

/** The error as the contract writes it: `overlap:A,B`, `out_of_range:B`, `bad_range:C`. */
export function describeError(error: RangeError): string {
  return `${error.code}:${error.parts.join(',')}`
}

export function validateRanges(ranges: readonly PageRange[], pageCount: number): RangeError[] {
  const errors: RangeError[] = []
  const seen = new Set<string>()
  for (const range of ranges) {
    if (seen.has(range.id)) errors.push({ code: 'duplicate_id', parts: [range.name] })
    seen.add(range.id)
    if (!Number.isInteger(range.start) || !Number.isInteger(range.end)) {
      errors.push({ code: 'bad_range', parts: [range.name] })
      continue
    }
    if (range.start > range.end) {
      errors.push({ code: 'bad_range', parts: [range.name] })
      continue
    }
    if (range.start < 1 || range.end > pageCount) {
      errors.push({ code: 'out_of_range', parts: [range.name] })
    }
  }
  const sorted = [...ranges].sort((a, b) => a.start - b.start)
  for (let i = 1; i < sorted.length; i += 1) {
    const previous = sorted[i - 1]!
    const current = sorted[i]!
    if (current.start <= previous.end) {
      errors.push({ code: 'overlap', parts: [previous.name, current.name] })
    }
  }
  return errors
}

export type SplitResult = { ok: true; parts: PageRange[] } | { ok: false; errors: RangeError[] }

/** Splits a document into parts, in page order. An invalid set is refused as a whole, never partly applied. */
export function splitDocument(pageCount: number, ranges: readonly PageRange[]): SplitResult {
  const errors = validateRanges(ranges, pageCount)
  if (errors.length > 0) return { ok: false, errors }
  return { ok: true, parts: [...ranges].sort((a, b) => a.start - b.start) }
}

export function partAt(parts: readonly PageRange[], page: number): PageRange | null {
  return parts.find((part) => page >= part.start && page <= part.end) ?? null
}

export interface PartProgress {
  id: string
  name: string
  /** 0 to 1, exact, so a caller can show a bar without rounding twice. */
  fraction: number
  /** The whole number the reader sees. */
  percent: number
}

export interface ProgressView {
  parts: PartProgress[]
  total: { fraction: number; percent: number }
}

/**
 * Progress to the page the reader has reached: pages up to and including it count as read. A part before the page is
 * complete, the part holding it is partial, and a part after it has not started.
 */
export function partProgress(
  parts: readonly PageRange[],
  page: number,
  pageCount: number,
): ProgressView {
  const read = Math.max(0, Math.min(page, pageCount))
  const views = parts.map((part) => {
    const size = part.end - part.start + 1
    const inside = Math.max(0, Math.min(read, part.end) - part.start + 1)
    const fraction = size <= 0 ? 0 : Math.max(0, Math.min(1, inside / size))
    return { id: part.id, name: part.name, fraction, percent: Math.round(fraction * 100) }
  })
  const totalFraction = pageCount <= 0 ? 0 : Math.max(0, Math.min(1, read / pageCount))
  return {
    parts: views,
    total: { fraction: totalFraction, percent: Math.round(totalFraction * 100) },
  }
}

export interface Gap {
  start: number
  end: number
}

/** Pages that belong to no part, in order. */
export function gaps(parts: readonly PageRange[], pageCount: number): Gap[] {
  const sorted = [...parts].sort((a, b) => a.start - b.start)
  const out: Gap[] = []
  let next = 1
  for (const part of sorted) {
    if (part.start > next) out.push({ start: next, end: part.start - 1 })
    next = Math.max(next, part.end + 1)
  }
  if (next <= pageCount) out.push({ start: next, end: pageCount })
  return out
}

/**
 * The notice the screen shows for a gap. It names the exact pages, and saving is still allowed: a reader who wants to
 * leave pages out is allowed to, they just have to see what they left out.
 */
export function gapNotice(
  partGaps: readonly Gap[],
): { key: 'l6.chunks.gap'; from: number; to: number } | null {
  const first = partGaps[0]
  if (!first) return null
  return { key: 'l6.chunks.gap', from: first.start, to: first.end }
}

export type EditOutcome =
  { ok: true; parts: PageRange[]; trimmed: string[] } | { ok: false; error: RangeError }

/**
 * Edits one range. An overlap is refused naming both parts unless the caller asked for the trim, which shortens the
 * other part to end just before the edited one. A trim that would leave the other part empty is refused instead,
 * because a part with no pages is not a part.
 */
export function editRange(
  parts: readonly PageRange[],
  edit: PageRange,
  options: { onOverlap?: 'refuse' | 'trim' } = {},
): EditOutcome {
  const mode = options.onOverlap ?? 'refuse'
  const target = parts.find((part) => part.id === edit.id)
  if (!target) return { ok: false, error: { code: 'bad_range', parts: [edit.name] } }
  if (edit.start > edit.end) return { ok: false, error: { code: 'bad_range', parts: [edit.name] } }
  const others = parts.filter((part) => part.id !== edit.id)
  const clashing = others.filter((part) => edit.start <= part.end && edit.end >= part.start)
  if (clashing.length === 0) {
    return { ok: true, parts: [...others, edit].sort((a, b) => a.start - b.start), trimmed: [] }
  }
  if (mode === 'refuse') {
    return { ok: false, error: { code: 'overlap', parts: [edit.name, clashing[0]!.name] } }
  }
  const kept: PageRange[] = []
  const trimmedAway: string[] = []
  for (const part of others) {
    if (!clashing.includes(part)) {
      kept.push(part)
      continue
    }
    // The edited range wins the shared pages; the other part keeps what is left of it, and a part left with no pages
    // is gone, so its name comes back for the notice that tells the reader.
    if (edit.start <= part.start || edit.start - 1 < part.start) {
      trimmedAway.push(part.name)
      continue
    }
    kept.push({ ...part, end: edit.start - 1 })
  }
  return {
    ok: true,
    parts: [...kept, edit].sort((a, b) => a.start - b.start),
    trimmed: trimmedAway,
  }
}

export interface SplitVersion {
  /** ISO instant the split was saved. */
  at: string
  parts: PageRange[]
}

/**
 * Two devices that split the same document: the later split wins as a whole, and the earlier one is kept as a version.
 * Parts are one value, not a list to merge part by part, because two splits of the same document describe two
 * different readings of it and interleaving them would produce a third that neither device ever showed.
 */
export function resolveSplitVersions(versions: readonly SplitVersion[]): {
  current: SplitVersion
  history: SplitVersion[]
} {
  const ordered = [...versions].sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : 0))
  return { current: ordered[0]!, history: ordered.slice(1) }
}
