/**
 * Bulk capture tools (spec 17.57, PWR-001 to PWR-003 and PWR-008).
 *
 * Three pure planners and one safety table:
 * - `parseLinkList` (PWR-001): paste many links, one per line, get the captures to create plus a
 *   report of what was skipped and why. Duplicates collapse by URL key, the cap is 200.
 * - `planBulkTagMove` (PWR-002): add or remove tags and set a course on a selection; returns the
 *   exact before and after of every capture so the caller can undo.
 * - `planRetitle` (PWR-003): rename with placeholders and show a preview table first; conflicts
 *   (two captures landing on one title) are reported, never silently overwritten.
 * - `BULK_CAPS` and `checkBulkSize` (PWR-008): every bulk operation has a cap, shows its count and
 *   can be undone; this table is the single place the caps live.
 */
import { MAX_TAGS_PER_CAPTURE, normalizeCaptureTag, tagKey } from './folders-tags'
import { urlKey } from './sources'

/** Largest selection per bulk operation (PWR-008 rule 1). One table so web, native and CLI agree. */
export const BULK_CAPS = {
  links: 200,
  tagMove: 500,
  retitle: 200,
  savedSearch: 500,
  export: 1000,
} as const

export type BulkKind = keyof typeof BULK_CAPS

/** Seconds a finished bulk operation can be undone (PWR-008 rule 2). */
export const BULK_UNDO_WINDOW_SECONDS = 30 * 60

export function checkBulkSize(
  kind: BulkKind,
  count: number,
):
  | { ok: true; count: number }
  | { ok: false; error: 'empty' | 'over-cap'; cap: number; count: number } {
  const cap = BULK_CAPS[kind]
  if (count <= 0) return { ok: false, error: 'empty', cap, count }
  if (count > cap) return { ok: false, error: 'over-cap', cap, count }
  return { ok: true, count }
}

export type LinkSkipReason = 'not-a-link' | 'duplicate' | 'over-cap' | 'too-long'

export interface LinkDraft {
  url: string
  /** 1-based line the link was on. */
  line: number
}

export interface LinkListResult {
  create: LinkDraft[]
  skipped: { line: number; text: string; reason: LinkSkipReason }[]
  /** Lines that were blank or comments; reported so the count adds up. */
  ignored: number
}

/** Longest URL a capture stores. */
export const MAX_URL_CHARS = 2000

/**
 * Parse pasted text into links. A line may be a bare URL, a markdown link `[t](u)`, or text with a
 * URL in it (the first one is used). Lines starting with `#` or `//` are comments. Links already
 * in `existingKeys` are duplicates too, so pasting the same list twice creates nothing.
 */
export function parseLinkList(
  text: string,
  existingKeys: Iterable<string> = [],
  cap: number = BULK_CAPS.links,
): LinkListResult {
  const seen = new Set<string>(existingKeys)
  const result: LinkListResult = { create: [], skipped: [], ignored: 0 }
  const lines = text.replace(/\r\n?/g, '\n').split('\n')
  for (let i = 0; i < lines.length; i += 1) {
    const raw = lines[i]!.trim()
    const line = i + 1
    if (!raw || raw.startsWith('#') || raw.startsWith('//')) {
      result.ignored += 1
      continue
    }
    const md = /\]\((https?:\/\/[^)\s]+)\)/.exec(raw)
    const bare = /https?:\/\/[^\s<>"')\]]+/.exec(raw)
    const url = (md?.[1] ?? bare?.[0] ?? '').replace(/[.,;:!?]+$/, '')
    if (!url || urlKey(url) === null) {
      result.skipped.push({ line, text: raw.slice(0, 120), reason: 'not-a-link' })
      continue
    }
    if (url.length > MAX_URL_CHARS) {
      result.skipped.push({ line, text: raw.slice(0, 120), reason: 'too-long' })
      continue
    }
    const key = urlKey(url)!
    if (seen.has(key)) {
      result.skipped.push({ line, text: url, reason: 'duplicate' })
      continue
    }
    if (result.create.length >= cap) {
      result.skipped.push({ line, text: url, reason: 'over-cap' })
      continue
    }
    seen.add(key)
    result.create.push({ url, line })
  }
  return result
}

export interface BulkCapture {
  id: number
  tags: string[]
  course: string | null
  title?: string | null
}

export interface BulkTagMoveOptions {
  addTags?: string[]
  removeTags?: string[]
  /** `undefined` leaves the course alone; `null` clears it. */
  course?: string | null
}

export interface BulkWrite {
  id: number
  before: { tags: string[]; course: string | null }
  after: { tags: string[]; course: string | null }
}

export type BulkError = 'nothing-to-do' | 'bad-tag' | 'too-many-tags' | 'over-cap' | 'empty'

export interface BulkTagMovePlan {
  writes: BulkWrite[]
  /** Captures already in the target state, left alone. */
  unchanged: number
}

/** Plan a bulk tag and course change over a selection. */
export function planBulkTagMove(
  selection: BulkCapture[],
  opts: BulkTagMoveOptions,
): { ok: true; plan: BulkTagMovePlan } | { ok: false; error: BulkError; id?: number } {
  const size = checkBulkSize('tagMove', selection.length)
  if (!size.ok) return { ok: false, error: size.error }
  const add: string[] = []
  for (const raw of opts.addTags ?? []) {
    const t = normalizeCaptureTag(raw)
    if (!t.ok) return { ok: false, error: 'bad-tag' }
    add.push(t.tag)
  }
  const remove = new Set((opts.removeTags ?? []).map(tagKey))
  const course =
    opts.course === undefined ? undefined : opts.course === null ? null : opts.course.trim() || null
  if (add.length === 0 && remove.size === 0 && course === undefined)
    return { ok: false, error: 'nothing-to-do' }

  const writes: BulkWrite[] = []
  let unchanged = 0
  for (const c of selection) {
    const kept = c.tags.filter((t) => !remove.has(tagKey(t)))
    const have = new Set(kept.map(tagKey))
    const tags = [...kept]
    for (const t of add) {
      if (!have.has(tagKey(t))) {
        have.add(tagKey(t))
        tags.push(t)
      }
    }
    if (tags.length > MAX_TAGS_PER_CAPTURE) return { ok: false, error: 'too-many-tags', id: c.id }
    const nextCourse = course === undefined ? c.course : course
    const same =
      tags.length === c.tags.length &&
      tags.every((t, i) => t === c.tags[i]) &&
      nextCourse === c.course
    if (same) {
      unchanged += 1
      continue
    }
    writes.push({
      id: c.id,
      before: { tags: [...c.tags], course: c.course },
      after: { tags, course: nextCourse },
    })
  }
  return { ok: true, plan: { writes, unchanged } }
}

/** Swap before and after so the same writer undoes a plan. */
export function undoBulkPlan(plan: BulkTagMovePlan): BulkWrite[] {
  return plan.writes.map((w) => ({ id: w.id, before: w.after, after: w.before }))
}

export interface RetitleRow {
  id: number
  before: string
  after: string
  /** Why this row will not be written, when it will not. */
  problem: 'conflict' | 'empty' | 'too-long' | null
}

export interface RetitleContext {
  /** Course the capture belongs to, for `{course}`. */
  course?: string | null
  /** ISO date the capture was made, for `{date}`. */
  createdAt: string
}

export const MAX_TITLE_CHARS = 200

/**
 * Placeholders: `{title}` the current title, `{n}` the position in the selection (1-based),
 * `{n:3}` zero padded to a width, `{date}` the capture date `YYYY-MM-DD`, `{course}`. Unknown
 * placeholders stay as typed so a typo is visible in the preview instead of vanishing. All text is
 * kept as written, so Arabic titles and Arabic-Indic digits pass through untouched.
 */
export function expandTitlePattern(
  pattern: string,
  title: string,
  index: number,
  ctx: RetitleContext,
): string {
  return pattern.replace(
    /\{(title|n(?::(\d{1,2}))?|date|course)\}/g,
    (_m, name: string, width?: string) => {
      if (name === 'title') return title
      if (name.startsWith('n')) return String(index + 1).padStart(width ? Number(width) : 0, '0')
      if (name === 'date') return ctx.createdAt.slice(0, 10)
      return ctx.course ?? ''
    },
  )
}

/**
 * Preview a bulk retitle. A row has a `problem` when its new title is empty, over the cap, or the
 * same as another row's new title or an existing title outside the selection (case-insensitive).
 * Nothing is written for a row with a problem; the caller shows the table and writes `ok` rows.
 */
export function planRetitle(
  selection: (BulkCapture & { title: string; createdAt: string })[],
  pattern: string,
  otherTitles: Iterable<string> = [],
): { ok: true; rows: RetitleRow[]; writable: number } | { ok: false; error: BulkError } {
  const size = checkBulkSize('retitle', selection.length)
  if (!size.ok) return { ok: false, error: size.error === 'empty' ? 'empty' : 'over-cap' }
  if (!pattern.trim()) return { ok: false, error: 'nothing-to-do' }
  const taken = new Set([...otherTitles].map((t) => t.trim().toLocaleLowerCase()))
  const next = selection.map((c, i) =>
    expandTitlePattern(pattern, c.title, i, { course: c.course, createdAt: c.createdAt })
      .replace(/\s+/g, ' ')
      .trim(),
  )
  const counts = new Map<string, number>()
  for (const t of next)
    counts.set(t.toLocaleLowerCase(), (counts.get(t.toLocaleLowerCase()) ?? 0) + 1)
  const rows: RetitleRow[] = selection.map((c, i) => {
    const after = next[i]!
    const key = after.toLocaleLowerCase()
    let problem: RetitleRow['problem'] = null
    if (!after) problem = 'empty'
    else if (after.length > MAX_TITLE_CHARS) problem = 'too-long'
    else if (
      (counts.get(key) ?? 0) > 1 ||
      (taken.has(key) && key !== c.title.trim().toLocaleLowerCase())
    )
      problem = 'conflict'
    return { id: c.id, before: c.title, after, problem }
  })
  return {
    ok: true,
    rows,
    writable: rows.filter((r) => r.problem === null && r.after !== r.before).length,
  }
}
