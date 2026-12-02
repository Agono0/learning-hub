/**
 * Splitting a long reading into parts (spec 18.61 TKN-001, TKN-008).
 *
 * A part is a named page range, 1 based and inclusive, on one document. The
 * ranges are checked as a whole rather than one at a time: a range that is
 * fine on its own can still overlap its neighbour, and the message has to name
 * both parts so the reader can fix the one they meant.
 *
 * Progress is per part and for the document. The part fraction counts the
 * page being read, so page 45 inside 31..70 is 15 of 40 pages, not 14: the
 * page you are on has been read.
 */

export interface PartRange {
  id: string
  name: string
  /** First page of the part, 1 based and inclusive. */
  start: number
  /** Last page of the part, inclusive. */
  end: number
}

export type RangeProblem =
  | { code: 'out_of_range'; id: string; start: number; end: number }
  | { code: 'bad_range'; id: string; start: number; end: number }
  | { code: 'overlap'; parts: [string, string] }
  | { code: 'trimmed_away'; id: string }

export interface RangeCheck {
  ok: boolean
  parts: PartRange[]
  problems: RangeProblem[]
}

export interface SplitOptions {
  /**
   * TKN-008 case 2: an overlap is refused by default and the error names both
   * parts; `trim` shortens the later part instead.
   */
  overlap?: 'refuse' | 'trim'
}

const byStart = (a: PartRange, b: PartRange) => a.start - b.start || a.end - b.end

/**
 * Validates the whole list against the document. Structural problems (a range
 * outside the document, or one that ends before it starts) are reported first
 * and the list is returned unchanged, because trimming an overlap on top of a
 * broken range would hide the range the reader has to fix.
 */
export function validateRanges(
  ranges: PartRange[],
  pageCount: number,
  opts: SplitOptions = {},
): RangeCheck {
  const problems: RangeProblem[] = []
  for (const part of ranges) {
    const whole = Number.isInteger(part.start) && Number.isInteger(part.end)
    if (!whole || part.start > part.end) {
      problems.push({ code: 'bad_range', id: part.id, start: part.start, end: part.end })
    } else if (part.start < 1 || part.end > pageCount) {
      problems.push({ code: 'out_of_range', id: part.id, start: part.start, end: part.end })
    }
  }
  if (problems.length > 0) return { ok: false, parts: [...ranges].sort(byStart), problems }

  const ordered = [...ranges].sort(byStart)
  const mode = opts.overlap ?? 'refuse'
  const kept: PartRange[] = []
  for (const part of ordered) {
    const prev = kept[kept.length - 1]
    if (prev && part.start <= prev.end) {
      if (mode === 'refuse') {
        problems.push({ code: 'overlap', parts: [prev.id, part.id] })
        kept.push(part)
        continue
      }
      const start = prev.end + 1
      if (start > part.end) {
        problems.push({ code: 'trimmed_away', id: part.id })
        continue
      }
      kept.push({ ...part, start })
      continue
    }
    kept.push(part)
  }
  return { ok: problems.length === 0, parts: kept, problems }
}

/** TKN-001: the parts of a document, in page order, after the same checks. */
export function splitDocument(
  doc: { pageCount: number },
  ranges: PartRange[],
  opts: SplitOptions = {},
): RangeCheck {
  return validateRanges(ranges, doc.pageCount, opts)
}

export interface PartProgress {
  id: string
  name: string
  start: number
  end: number
  /** 0 to 100, exact; the screen rounds for display. */
  percent: number
}

export interface ReadingProgress {
  parts: PartProgress[]
  /** 0 to 100 for the document as a whole. */
  total: number
}

function pageCountOf(parts: PartRange[]): number {
  return parts.reduce((max, part) => Math.max(max, part.end), 0)
}

/** TKN-008 case 5: progress at a page, per part and for the document. */
export function partProgress(
  parts: PartRange[],
  page: number,
  pageCount = pageCountOf(parts),
): ReadingProgress {
  const rows = parts.map((part) => {
    const span = part.end - part.start + 1
    const read = page < part.start ? 0 : page >= part.end ? span : page - part.start + 1
    return {
      id: part.id,
      name: part.name,
      start: part.start,
      end: part.end,
      percent: span > 0 ? (read / span) * 100 : 0,
    }
  })
  const total = pageCount > 0 ? Math.min(100, Math.max(0, (page / pageCount) * 100)) : 0
  return { parts: rows, total }
}

/** TKN-008 case 5: 37.5 shows as 38 and 45 as 45. */
export function roundPercent(percent: number): number {
  return Math.round(percent)
}

/** Pages that belong to no part, as inclusive ranges (TKN-008 case 3). */
export function findGaps(
  parts: PartRange[],
  pageCount: number,
): Array<{ start: number; end: number }> {
  const ordered = [...parts].sort(byStart)
  const gaps: Array<{ start: number; end: number }> = []
  let next = 1
  for (const part of ordered) {
    if (part.start > next) gaps.push({ start: next, end: part.start - 1 })
    next = Math.max(next, part.end + 1)
  }
  if (next <= pageCount) gaps.push({ start: next, end: pageCount })
  return gaps
}

export interface Notice {
  key: string
  params: Record<string, string>
}

/** The polite gap notice, one per gap, naming the exact pages. */
export function gapNotices(parts: PartRange[], pageCount: number): Notice[] {
  return findGaps(parts, pageCount).map((gap): Notice =>
    gap.start === gap.end
      ? { key: 'l7c.chunks.gapOne', params: { page: String(gap.start) } }
      : { key: 'l7c.chunks.gap', params: { from: String(gap.start), to: String(gap.end) } },
  )
}

/**
 * TKN-008 case 6: a highlight belongs to a part by its page, so editing a
 * neighbouring range moves it or leaves it where the page is now.
 */
export function partOfPage(parts: PartRange[], page: number): PartRange | null {
  for (const part of parts) {
    if (page >= part.start && page <= part.end) return part
  }
  return null
}

/** The message for a problem, so every screen words it the same way. */
export function problemNotice(
  problem: RangeProblem,
  parts: PartRange[],
  pageCount: number,
): Notice {
  switch (problem.code) {
    case 'overlap': {
      const [a, b] = problem.parts
      const nameA = parts.find((p) => p.id === a)?.name ?? a
      const nameB = parts.find((p) => p.id === b)?.name ?? b
      return { key: 'l7c.chunks.overlap', params: { a: nameA, b: nameB } }
    }
    case 'out_of_range': {
      const name = parts.find((p) => p.id === problem.id)?.name ?? problem.id
      return { key: 'l7c.chunks.outOfRange', params: { name, pages: String(pageCount) } }
    }
    case 'bad_range': {
      const name = parts.find((p) => p.id === problem.id)?.name ?? problem.id
      return { key: 'l7c.chunks.badRange', params: { name } }
    }
    case 'trimmed_away': {
      const name = parts.find((p) => p.id === problem.id)?.name ?? problem.id
      return { key: 'l7c.chunks.trimmedAway', params: { name } }
    }
  }
}

/**
 * TKN-008 case 7: parts are one value, not a merge by part. The later split
 * wins whole and the earlier is kept as a version.
 */
export interface PartsVersion {
  parts: PartRange[]
  at: number
}

export function laterSplit(
  local: PartsVersion,
  remote: PartsVersion,
): {
  parts: PartRange[]
  version: PartsVersion | null
} {
  if (remote.at === local.at) return { parts: local.parts, version: null }
  return remote.at > local.at
    ? { parts: remote.parts, version: local }
    : { parts: local.parts, version: remote }
}
