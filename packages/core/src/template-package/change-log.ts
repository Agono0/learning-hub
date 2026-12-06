/**
 * Change log and release notes (VTB-520). Every release carries a plain note in the default
 * language, tagged change entries, and a summary generated from the diff, so the creator's words
 * and the facts sit together and a note that contradicts the diff is flagged (rule 2). The note
 * lives in the release manifest, so the signature covers it and it cannot change in transit
 * (rule 9), and it is never edited after publication: a correction is the next version's note
 * (rule 3).
 */
import type { ReleaseDiff } from './diff'

/** Rule 1: a note is 10 to 600 characters in the default language. */
export const CHANGE_NOTE_MIN = 10
export const CHANGE_NOTE_MAX = 600
/** Rule 1: every entry carries one of these tags. */
export const CHANGE_TAGS = ['fix', 'added', 'changed', 'removed'] as const
export type ChangeTag = (typeof CHANGE_TAGS)[number]
/** A release with more entries than this is a wall of text, not a change log. */
export const MAX_CHANGE_ENTRIES = 40

export interface ChangeEntry {
  tag: ChangeTag
  text: string
}

/** Counts generated from the diff, never typed by the creator (rule 2). */
export interface GeneratedSummary {
  pages: { added: number; removed: number; changed: number }
  nodes: { added: number; removed: number; moved: number; restyled: number }
  widgets: number
  strings: number
  tokens: number
  assets: number
  total: number
  /** True when any change touches learner state (VTB-501 rule 3). */
  touchesLearnerData: boolean
  /** True when the diff was cut at its cap, so the counts are a floor. */
  truncated: boolean
}

export interface ChangeLog {
  note: string
  changes: ChangeEntry[]
  /** Filled by `changeLogPayload`; a creator never types this. */
  summary?: GeneratedSummary
}

export type ChangeLogProblemCode =
  'note-too-short' | 'note-too-long' | 'no-entries' | 'too-many-entries' | 'bad-tag' | 'empty-entry'

export interface ChangeLogProblem {
  code: ChangeLogProblemCode
  message: string
}

export interface ChangeLogCheck {
  ok: boolean
  problems: ChangeLogProblem[]
}

const isTag = (value: unknown): value is ChangeTag =>
  typeof value === 'string' && (CHANGE_TAGS as readonly string[]).includes(value)

/**
 * Rule 1: a release cannot be published without a note of 10 to 600 characters and at least one
 * tagged entry. The check runs on the manifest payload, so an untagged or empty release is refused
 * at publish time rather than discovered by a learner.
 */
export function validateChangeLog(input: { note?: unknown; changes?: unknown }): ChangeLogCheck {
  const problems: ChangeLogProblem[] = []
  const note = typeof input.note === 'string' ? input.note.trim() : ''
  if (note.length < CHANGE_NOTE_MIN) {
    problems.push({
      code: 'note-too-short',
      message: `A change note needs at least ${CHANGE_NOTE_MIN} characters`,
    })
  }
  if (note.length > CHANGE_NOTE_MAX) {
    problems.push({
      code: 'note-too-long',
      message: `A change note may be at most ${CHANGE_NOTE_MAX} characters`,
    })
  }
  const entries = Array.isArray(input.changes) ? input.changes : []
  if (entries.length === 0) {
    problems.push({ code: 'no-entries', message: 'A release needs at least one change entry' })
  }
  if (entries.length > MAX_CHANGE_ENTRIES) {
    problems.push({
      code: 'too-many-entries',
      message: `A change log may carry at most ${MAX_CHANGE_ENTRIES} entries`,
    })
  }
  entries.forEach((entry, index) => {
    const candidate = entry as Partial<ChangeEntry> | null
    if (!candidate || !isTag(candidate.tag)) {
      problems.push({
        code: 'bad-tag',
        message: `Entry ${index + 1} needs a tag: ${CHANGE_TAGS.join(', ')}`,
      })
    }
    if (typeof candidate?.text !== 'string' || candidate.text.trim().length === 0) {
      problems.push({ code: 'empty-entry', message: `Entry ${index + 1} needs text` })
    }
  })
  return { ok: problems.length === 0, problems }
}

/** Rule 2: the generated summary is read off the diff, so it cannot disagree with the release. */
export function summarizeDiff(diff: ReleaseDiff): GeneratedSummary {
  const summary: GeneratedSummary = {
    pages: { added: 0, removed: 0, changed: 0 },
    nodes: { added: 0, removed: 0, moved: 0, restyled: 0 },
    widgets: 0,
    strings: 0,
    tokens: 0,
    assets: 0,
    total: diff.total,
    touchesLearnerData: false,
    truncated: diff.truncated,
  }
  for (const change of diff.changes) {
    if (change.touchesLearnerState) summary.touchesLearnerData = true
    switch (change.kind) {
      case 'page-added':
        summary.pages.added += 1
        break
      case 'page-removed':
        summary.pages.removed += 1
        break
      case 'page-changed':
        summary.pages.changed += 1
        break
      case 'node-added':
        summary.nodes.added += 1
        summary.widgets += 1
        break
      case 'node-removed':
        summary.nodes.removed += 1
        summary.widgets += 1
        break
      case 'node-moved':
        summary.nodes.moved += 1
        break
      case 'node-kind':
      case 'node-order':
        summary.nodes.restyled += 1
        summary.widgets += 1
        break
      case 'style':
        if (change.structural) summary.nodes.restyled += 1
        break
      case 'string':
        summary.strings += 1
        break
      case 'token':
        summary.tokens += 1
        break
      case 'asset':
        summary.assets += 1
        break
      default:
        break
    }
  }
  return summary
}

interface ClaimRule {
  /** Lower-case phrases a note uses to say "this did not happen". */
  phrases: string[]
  /** The fact that contradicts the claim. */
  contradictedBy: (summary: GeneratedSummary) => boolean
  message: string
}

const CLAIM_RULES: ClaimRule[] = [
  {
    phrases: [
      'no layout change',
      'no layout changes',
      'layout unchanged',
      'بدون تغييرات في التصميم',
      'لا تغييرات في التصميم',
    ],
    contradictedBy: (s) => s.nodes.restyled > 0 || s.nodes.moved > 0,
    message: 'The note says the layout did not change, but the diff moves or restyles nodes',
  },
  {
    phrases: ['no new pages', 'no pages added', 'بدون صفحات جديدة', 'لا صفحات جديدة'],
    contradictedBy: (s) => s.pages.added > 0,
    message: 'The note says no pages were added, but the diff adds pages',
  },
  {
    phrases: [
      'no new widgets',
      'no new blocks',
      'no widgets added',
      'بدون عناصر جديدة',
      'لا عناصر جديدة',
    ],
    contradictedBy: (s) => s.nodes.added > 0,
    message: 'The note says no widgets were added, but the diff adds nodes',
  },
  {
    phrases: [
      'no text changes',
      'no wording changes',
      'بدون تغييرات في النصوص',
      'لا تغييرات في النصوص',
    ],
    contradictedBy: (s) => s.strings > 0,
    message: 'The note says the text did not change, but the diff changes strings',
  },
  {
    phrases: [
      'no changes to your answers',
      'your answers are untouched',
      'does not touch your answers',
      'لا يمس إجاباتك',
    ],
    contradictedBy: (s) => s.touchesLearnerData,
    message: 'The note says learner answers are untouched, but the diff touches learner state',
  },
]

/**
 * Rule 2: a note that contradicts the diff is flagged to the creator, never silently published.
 * The warning is advisory: the creator may know something the diff cannot see, so the release is
 * not refused, but the contradiction is on the record before it ships.
 */
export function contradictionWarnings(note: string, summary: GeneratedSummary): string[] {
  const haystack = note.toLowerCase()
  const warnings: string[] = []
  for (const rule of CLAIM_RULES) {
    if (!rule.phrases.some((phrase) => haystack.includes(phrase))) continue
    if (rule.contradictedBy(summary)) warnings.push(rule.message)
  }
  return warnings
}

/** Attaches the generated summary to a checked change log, for storage in the manifest. */
export function changeLogPayload(log: ChangeLog, diff: ReleaseDiff): ChangeLog {
  const check = validateChangeLog(log)
  if (!check.ok) {
    const first = check.problems[0] as ChangeLogProblem
    throw new Error(first.message)
  }
  return {
    note: log.note.trim(),
    changes: log.changes.map((entry) => ({ tag: entry.tag, text: entry.text.trim() })),
    summary: summarizeDiff(diff),
  }
}

/**
 * Rule 8: notes are translated like other strings and fall back to the default language when a
 * translation is missing. An empty translation is a missing one, not an empty note.
 */
export function localizedNote(
  log: ChangeLog,
  locale: string,
  translations: Record<string, string> = {},
): string {
  const translated = translations[locale]?.trim()
  return translated && translated.length > 0 ? translated : log.note
}
