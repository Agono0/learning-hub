/**
 * Release change log (VTB-520). Every release carries a plain note the learner reads before an
 * update applies, written by the creator: 10 to 600 characters in the release's default language,
 * each change tagged `fix`, `added`, `changed` or `removed`. Beside the creator's words the system
 * puts a summary generated from the release diff (VTB-501), so the facts sit next to the claim, and
 * a note that contradicts its own diff is flagged to the creator before publishing (rule 2).
 *
 * The note is never edited after publication (rule 3): this module only checks a note before a
 * release is built, and reads one back afterwards. The note lives in the release manifest, so the
 * release signature covers it (rule 9) and it cannot be changed in transit.
 */
import type { ReleaseDiff } from './diff'

export const NOTE_MIN = 10
export const NOTE_MAX = 600

export const CHANGE_TAGS = ['fix', 'added', 'changed', 'removed'] as const
export type ChangeTag = (typeof CHANGE_TAGS)[number]

export interface ChangeLine {
  tag: ChangeTag
  text: string
}

/** Counts the system derives from the diff; the learner sees them beside the creator's note. */
export interface GeneratedSummary {
  pages: number
  widgets: number
  strings: number
  tokens: number
  /** Every change the diff lists, so a truncated diff still says how big it was (VTB-501 rule 7). */
  total: number
}

export interface ChangeLog {
  note: string
  changes: ChangeLine[]
  generatedSummary: GeneratedSummary
  /** BCP 47 tag of the language the note is written in (rule 8). */
  language: string
}

export type NoteCode =
  | 'note-required'
  | 'note-too-short'
  | 'note-too-long'
  | 'bad-tag'
  | 'change-text-required'
  | 'change-text-too-long'

export type NoteCheck =
  | { ok: true; log: ChangeLog }
  | { ok: false; code: NoteCode; message: string; at?: number }

const count = (diff: ReleaseDiff, kinds: readonly string[]): number =>
  diff.changes.filter((c) => kinds.includes(c.kind)).length

/** The generated half of a change log: what the diff says changed, in learner-facing counts. */
export function generatedSummary(diff: ReleaseDiff): GeneratedSummary {
  return {
    pages: count(diff, ['page-added', 'page-removed', 'page-changed']),
    widgets: count(diff, ['node-added', 'node-removed', 'node-kind']),
    strings: diff.changes.some((c) => c.kind === 'string') ? 1 : 0,
    tokens: count(diff, ['token']),
    total: diff.total,
  }
}

/**
 * Check a creator's note and change lines against rule 1. `language` defaults to the release's
 * default language; a missing translation falls back to it (rule 8).
 */
export function checkChangeNote(input: {
  note: string
  changes?: readonly { tag: string; text: string }[]
  diff: ReleaseDiff
  language?: string
}): NoteCheck {
  const note = input.note.trim()
  if (note.length === 0)
    return { ok: false, code: 'note-required', message: 'a release needs a change note' }
  if (note.length < NOTE_MIN)
    return {
      ok: false,
      code: 'note-too-short',
      message: `the note needs at least ${NOTE_MIN} characters`,
      at: note.length,
    }
  if (note.length > NOTE_MAX)
    return {
      ok: false,
      code: 'note-too-long',
      message: `the note allows at most ${NOTE_MAX} characters`,
      at: note.length,
    }
  const changes: ChangeLine[] = []
  for (const [index, raw] of (input.changes ?? []).entries()) {
    if (!(CHANGE_TAGS as readonly string[]).includes(raw.tag))
      return { ok: false, code: 'bad-tag', message: `change ${index + 1} needs a known tag`, at: index }
    const text = raw.text.trim()
    if (text.length === 0)
      return {
        ok: false,
        code: 'change-text-required',
        message: `change ${index + 1} needs a description`,
        at: index,
      }
    if (text.length > NOTE_MAX)
      return {
        ok: false,
        code: 'change-text-too-long',
        message: `change ${index + 1} allows at most ${NOTE_MAX} characters`,
        at: index,
      }
    changes.push({ tag: raw.tag as ChangeTag, text })
  }
  return {
    ok: true,
    log: {
      note,
      changes,
      generatedSummary: generatedSummary(input.diff),
      language: (input.language ?? 'en').trim() || 'en',
    },
  }
}

export type ContradictionCode =
  | 'claims-no-layout-changes'
  | 'claims-no-new-content'
  | 'claims-nothing-removed'
  | 'claims-text-only'

export interface Contradiction {
  code: ContradictionCode
  /** What the diff actually holds, so the warning can name it. */
  detail: string
}

const CLAIM_NO_LAYOUT = /\bno\s+(?:layout|design|visual|style)\s+(?:changes?|updates?)\b/i
const CLAIM_NO_NEW = /\bno\s+(?:new|added)\s+(?:content|pages?|widgets?|items?|nodes?)\b/i
const CLAIM_NOTHING_REMOVED = /\b(?:nothing|no\s+(?:pages?|widgets?|content|nodes?))\s+(?:was\s+|were\s+)?(?:removed|deleted)\b/i
const CLAIM_TEXT_ONLY = /\b(?:only|just)\s+(?:text|wording|copy|words)\b/i

const structural = (diff: ReleaseDiff): number =>
  diff.changes.filter(
    (c) => (c.kind === 'style' && c.structural) || c.kind === 'breakpoint' || c.kind === 'node-kind',
  ).length

const added = (diff: ReleaseDiff): number =>
  diff.changes.filter((c) => c.kind === 'node-added' || c.kind === 'page-added').length

const removed = (diff: ReleaseDiff): number =>
  diff.changes.filter((c) => c.kind === 'node-removed' || c.kind === 'page-removed').length

/**
 * A note that says the opposite of its diff (rule 2). The check reads the note and each change
 * line; it only reports a claim the diff can disprove, never a claim it cannot judge.
 */
export function noteContradictions(
  note: string,
  diff: ReleaseDiff,
  changes: readonly ChangeLine[] = [],
): Contradiction[] {
  const text = [note, ...changes.map((c) => c.text)].join('\n')
  const out: Contradiction[] = []
  const layout = structural(diff)
  if (CLAIM_NO_LAYOUT.test(text) && layout > 0)
    out.push({ code: 'claims-no-layout-changes', detail: `${layout} layout changes` })
  const news = added(diff)
  if (CLAIM_NO_NEW.test(text) && news > 0)
    out.push({ code: 'claims-no-new-content', detail: `${news} additions` })
  const gone = removed(diff)
  if (CLAIM_NOTHING_REMOVED.test(text) && gone > 0)
    out.push({ code: 'claims-nothing-removed', detail: `${gone} removals` })
  if (CLAIM_TEXT_ONLY.test(text)) {
    const beyond = diff.changes.filter(
      (c) => !['string', 'meta', 'prop', 'style'].includes(c.kind) || (c.kind === 'style' && c.structural),
    ).length
    if (beyond > 0) out.push({ code: 'claims-text-only', detail: `${beyond} other changes` })
  }
  return out
}

/** True when any change in the release can reach what the learner typed (VTB-520 rule 4). */
export function touchesLearnerData(diff: ReleaseDiff): boolean {
  return diff.changes.some((c) => c.touchesLearnerState)
}

/** A published note, read back from the manifest. Unknown fields are dropped, never trusted. */
export function readChangeLog(raw: unknown): ChangeLog | null {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return null
  const v = raw as Record<string, unknown>
  if (typeof v.note !== 'string' || v.note.trim().length < NOTE_MIN) return null
  if (v.note.length > NOTE_MAX) return null
  const changes: ChangeLine[] = Array.isArray(v.changes)
    ? v.changes
        .filter(
          (c): c is { tag: ChangeTag; text: string } =>
            typeof c === 'object' &&
            c !== null &&
            typeof (c as Record<string, unknown>).tag === 'string' &&
            typeof (c as Record<string, unknown>).text === 'string' &&
            (CHANGE_TAGS as readonly string[]).includes((c as Record<string, unknown>).tag as string),
        )
        .map((c) => ({ tag: c.tag, text: c.text.slice(0, NOTE_MAX) }))
    : []
  const summary = (v.generatedSummary ?? {}) as Record<string, unknown>
  const n = (key: string) => (typeof summary[key] === 'number' ? (summary[key] as number) : 0)
  return {
    note: v.note,
    changes,
    language: typeof v.language === 'string' && v.language.trim() ? v.language : 'en',
    generatedSummary: {
      pages: n('pages'),
      widgets: n('widgets'),
      strings: n('strings'),
      tokens: n('tokens'),
      total: n('total'),
    },
  }
}
