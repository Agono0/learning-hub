/**
 * The questions side of a portable exam profile, and the preview that text
 * imports go through first (spec 24/16 ARE-182+, 24/25 ARE-242+, 24/45).
 *
 * Pure: no clock, no IO, no storage. Two jobs:
 *
 * - move authored questions and passages in and out of a profile document with
 *   a whitelist, so ids and timestamps that belong to one database never ride
 *   along in a file;
 * - read the two deck text formats the app already parses (Anki text, the hub's
 *   own deck JSON) into question drafts, classifying every row instead of
 *   writing anything. The preview carries a fingerprint of the exact input, and
 *   the confirm step sends it back, so a file that changed after it was read
 *   cannot be written under an old preview (the `core/import/dryrun.ts` rule).
 */
import type { CardContent } from '../types'
// `parseAnkiTxt` is defined in `anki-core` (:553) and re-exported by `anki` (:12), so importing it from
// `anki` dragged the .apkg half - the module that lazily imports better-sqlite3 - into everything that
// reaches this file, and so into the core barrel's client graph (#6289). The text parser has no
// dependency on that half.
import { parseAnkiTxt } from '../anki-core'
import { parseHubDeckJson } from '../anki-export'
import { fnv1a64 } from '../export/hash'
import { normaliseProvenance } from '../exam-attribution'
import type { ExamQuestionProvenance } from '../exam-attribution'
import type { ExamQuestion, ExamQuestionDraft, ExamQuestionPayload } from '../exam-corpus/types'
import { questionKeyHash, validateExamQuestion } from '../exam-corpus/validate'
import type { ExamPassage, ExamPassageDraft } from '../exam-corpus/passages'
import { validateExamPassage } from '../exam-corpus/passages'
import { canonicalJson } from './versions'

/** A question as it sits in a file: the draft fields, a whole provenance, nothing else. */
export interface PortableQuestion {
  stableId: string
  type: ExamQuestionDraft['type']
  level: ExamQuestionDraft['level']
  prompt: string
  promptDirection: ExamQuestionDraft['promptDirection']
  payload: ExamQuestionPayload
  explanation: string
  passageStableId: string | null
  provenance: ExamQuestionProvenance
}

/** A passage as it sits in a file. */
export type PortablePassage = ExamPassageDraft

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)

/** The portable form of a stored or drafted question. Built field by field. */
export function toPortableQuestion(q: ExamQuestion | ExamQuestionDraft): PortableQuestion {
  return {
    stableId: q.stableId,
    type: q.type,
    level: q.level,
    prompt: q.prompt,
    promptDirection: q.promptDirection,
    payload: q.payload,
    explanation: q.explanation,
    passageStableId: q.passageStableId ?? null,
    provenance: normaliseProvenance(q.provenance),
  }
}

/** The portable form of a stored or drafted passage. */
export function toPortablePassage(p: ExamPassage | ExamPassageDraft): PortablePassage {
  return {
    stableId: p.stableId,
    title: p.title,
    body: p.body,
    language: p.language,
    direction: p.direction,
    footnotes: p.footnotes.map((f) => ({ ...f })),
    wordsPerMinute: p.wordsPerMinute,
  }
}

/** The draft a portable question becomes on import. */
export function portableQuestionToDraft(q: PortableQuestion): ExamQuestionDraft {
  return {
    stableId: q.stableId,
    type: q.type,
    level: q.level,
    prompt: q.prompt,
    promptDirection: q.promptDirection,
    payload: q.payload,
    explanation: q.explanation,
    passageStableId: q.passageStableId,
    provenance: q.provenance,
  }
}

/**
 * Hash of a corpus: the questions and passages as a file would carry them,
 * independent of order and of key order. Two profiles with the same config hash
 * and the same corpus hash are the same paper with the same questions.
 */
export function examCorpusHash(
  questions: readonly PortableQuestion[],
  passages: readonly PortablePassage[],
): string {
  const q = [...questions]
    .map(toPortableQuestion)
    .sort((a, b) => a.stableId.localeCompare(b.stableId))
  const p = [...passages]
    .map(toPortablePassage)
    .sort((a, b) => a.stableId.localeCompare(b.stableId))
  return fnv1a64(canonicalJson({ questions: q, passages: p }))
}

/** Shape problem found while reading the corpus half of a document. */
export interface CorpusDocumentViolation {
  path: string
  code: string
  messageKey: string
  params?: Record<string, string | number>
}

const shape = (path: string): CorpusDocumentViolation => ({
  path,
  code: 'document_shape_invalid',
  messageKey: 'exam.profile.import.error.document_shape_invalid',
})

/** Questions and passages a document carried, once they passed the corpus rules. */
export interface ReadCorpus {
  questions: PortableQuestion[]
  passages: PortablePassage[]
}

/**
 * Read the `questions` and `passages` of a document. An absent field is an
 * empty list (a version 1 file has neither). Every question runs the same
 * `validateExamQuestion` the editor runs, and every violation is returned with
 * its path, so a file is accepted whole or not at all.
 */
export function readDocumentCorpus(raw: Record<string, unknown>):
  | {
      ok: true
      corpus: ReadCorpus
    }
  | {
      ok: false
      violations: CorpusDocumentViolation[]
    } {
  const violations: CorpusDocumentViolation[] = []
  const rawQuestions = raw.questions ?? []
  const rawPassages = raw.passages ?? []
  if (!Array.isArray(rawQuestions)) violations.push(shape('questions'))
  if (!Array.isArray(rawPassages)) violations.push(shape('passages'))
  if (violations.length > 0) return { ok: false, violations }

  const passages: PortablePassage[] = []
  const passageIds = new Set<string>()
  ;(rawPassages as unknown[]).forEach((entry, i) => {
    const path = `passages[${i}]`
    if (!isRecord(entry) || typeof entry.stableId !== 'string') {
      violations.push(shape(path))
      return
    }
    const draft: PortablePassage = {
      stableId: entry.stableId,
      title: typeof entry.title === 'string' ? entry.title : '',
      body: typeof entry.body === 'string' ? entry.body : '',
      language: entry.language === 'ar' ? 'ar' : entry.language === 'en' ? 'en' : ('' as 'en'),
      direction: entry.direction === 'ltr' || entry.direction === 'rtl' ? entry.direction : 'auto',
      footnotes: Array.isArray(entry.footnotes)
        ? (entry.footnotes as PortablePassage['footnotes'][number][]).map((f) => ({ ...f }))
        : [],
      wordsPerMinute: typeof entry.wordsPerMinute === 'number' ? entry.wordsPerMinute : null,
    }
    for (const v of validateExamPassage(draft)) {
      violations.push({
        path: `${path}.${v.path}`,
        code: v.code,
        messageKey: v.messageKey,
        ...(v.params ? { params: v.params } : {}),
      })
    }
    if (passageIds.has(draft.stableId)) {
      violations.push({
        path: `${path}.stableId`,
        code: 'duplicate_stable_id',
        messageKey: 'exam.profile.import.error.duplicate_stable_id',
      })
    }
    passageIds.add(draft.stableId)
    passages.push(draft)
  })

  const questions: PortableQuestion[] = []
  const questionIds = new Set<string>()
  ;(rawQuestions as unknown[]).forEach((entry, i) => {
    const path = `questions[${i}]`
    if (
      !isRecord(entry) ||
      typeof entry.stableId !== 'string' ||
      typeof entry.prompt !== 'string' ||
      !isRecord(entry.payload)
    ) {
      violations.push(shape(path))
      return
    }
    const passageStableId = typeof entry.passageStableId === 'string' ? entry.passageStableId : null
    const draft: ExamQuestionDraft = {
      stableId: entry.stableId,
      type: entry.type as ExamQuestionDraft['type'],
      level: entry.level as ExamQuestionDraft['level'],
      prompt: entry.prompt,
      promptDirection:
        entry.promptDirection === 'ltr' || entry.promptDirection === 'rtl'
          ? entry.promptDirection
          : 'auto',
      payload: entry.payload as unknown as ExamQuestionPayload,
      explanation: typeof entry.explanation === 'string' ? entry.explanation : '',
      passageStableId,
      provenance: isRecord(entry.provenance)
        ? (entry.provenance as Partial<ExamQuestionProvenance>)
        : null,
    }
    for (const v of validateExamQuestion(draft)) {
      violations.push({
        path: `${path}.${v.path}`,
        code: v.code,
        messageKey: v.messageKey,
        ...(v.params ? { params: v.params } : {}),
      })
    }
    if (passageStableId !== null && !passageIds.has(passageStableId)) {
      violations.push({
        path: `${path}.passageStableId`,
        code: 'passage_reference_unknown',
        messageKey: 'exam.profile.import.error.passage_reference_unknown',
        params: { id: passageStableId },
      })
    }
    if (questionIds.has(draft.stableId)) {
      violations.push({
        path: `${path}.stableId`,
        code: 'duplicate_stable_id',
        messageKey: 'exam.profile.import.error.duplicate_stable_id',
      })
    }
    questionIds.add(draft.stableId)
    questions.push(toPortableQuestion(draft))
  })
  if (violations.length > 0) return { ok: false, violations }
  return { ok: true, corpus: { questions, passages } }
}

// ─── text imports ───────────────────────────────────────────────────────────

/** The text formats a question import reads. */
export type ExamQuestionTextFormat = 'anki-txt' | 'hub-deck'

/** What the preview says will happen to one input row. */
export type ExamImportRowStatus = 'new' | 'duplicate' | 'invalid' | 'unsupported'

export interface ExamImportPreviewRow {
  /** 1-based position in the input, so a person can find it at the source. */
  row: number
  status: ExamImportRowStatus
  /** First 80 characters of the prompt, or of the front of the card. */
  excerpt: string
  /** Catalog key and params for the reason; absent on a `new` row. */
  reasonKey?: string
  reasonParams?: Record<string, string | number>
  /** Present only on `new` rows; this is what a confirmed import writes. */
  draft?: ExamQuestionDraft
}

export interface ExamImportPreview {
  format: ExamQuestionTextFormat
  /** Fingerprint of the input text and the options; the confirm step sends it back. */
  fingerprint: string
  deckName: string
  counts: Record<ExamImportRowStatus, number> & { total: number }
  rows: ExamImportPreviewRow[]
}

export interface ExamImportPreviewOptions {
  /** Stable ids already in the target profile, so a second import skips what is there. */
  existingStableIds?: readonly string[]
  /** Provenance note carried onto every imported question (ARE-186). */
  licenseNote?: string
  /** File name or deck title written to the provenance ref. Defaults to the deck name. */
  sourceRef?: string
}

/** Thrown for input that is not the format at all (not one bad row). */
export class ExamImportFormatError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'ExamImportFormatError'
  }
}

const stripHtml = (s: string): string =>
  s
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .trim()

const CLOZE_RE = /\{\{c\d+::(.*?)(?:::.*?)?\}\}/g

const excerptOf = (s: string): string => stripHtml(s).replace(/\s+/g, ' ').slice(0, 80)

type CardLike = { format: string; content: CardContent; tags: string[] }

interface Mapped {
  draft?: Omit<ExamQuestionDraft, 'stableId' | 'provenance'>
  excerpt: string
  unsupported?: string
}

function mapCard(card: CardLike): Mapped {
  const c = card.content
  if (card.format === 'basic' && c.basic) {
    const prompt = stripHtml(c.basic.front)
    const answer = stripHtml(c.basic.back)
    return {
      excerpt: excerptOf(c.basic.front),
      draft: {
        type: 'typed',
        level: 'remember',
        prompt,
        promptDirection: 'auto',
        payload: {
          kind: 'typed',
          accepted: answer === '' || answer === '...' ? [] : [answer],
          caseSensitive: false,
        },
        explanation: '',
      },
    }
  }
  if (card.format === 'typein' && c.typein) {
    return {
      excerpt: excerptOf(c.typein.question),
      draft: {
        type: 'typed',
        level: 'remember',
        prompt: stripHtml(c.typein.question),
        promptDirection: 'auto',
        payload: {
          kind: 'typed',
          accepted: c.typein.acceptedAnswers.map(stripHtml),
          caseSensitive: false,
        },
        explanation: '',
      },
    }
  }
  if (card.format === 'mcq' && c.mcq) {
    return {
      excerpt: excerptOf(c.mcq.question),
      draft: {
        type: 'choice',
        level: 'understand',
        prompt: stripHtml(c.mcq.question),
        promptDirection: 'auto',
        payload: {
          kind: 'choice',
          options: c.mcq.options.map((text, i) => ({
            id: `o${i + 1}`,
            text: stripHtml(text),
            correct: i === c.mcq!.correctIndex,
          })),
        },
        explanation: c.mcq.rationale ? stripHtml(c.mcq.rationale) : '',
      },
    }
  }
  if (card.format === 'cloze' && c.cloze) {
    const text = c.cloze.text
    const found = [...text.matchAll(CLOZE_RE)].map((m) => m[1] ?? '')
    const accepted = (c.cloze.answers.length > 0 ? c.cloze.answers : found).map(stripHtml)
    return {
      excerpt: excerptOf(text),
      draft: {
        type: 'typed',
        level: 'remember',
        prompt: stripHtml(text.replace(CLOZE_RE, '____')),
        promptDirection: 'auto',
        payload: { kind: 'typed', accepted, caseSensitive: false },
        explanation: '',
      },
    }
  }
  return { excerpt: '', unsupported: card.format }
}

/** Stable id for an imported row: the same row imported twice gets the same id. */
export function importedStableId(prompt: string, payload: ExamQuestionPayload): string {
  return `imp-${fnv1a64(`${prompt}\u0000${questionKeyHash(payload)}`).slice(0, 12)}`
}

/**
 * Read deck text into a question preview. Nothing is written and nothing here
 * can write: the result is data. A row that cannot become a question is listed
 * with the reason, not dropped, so the person sees the loss before confirming.
 */
export function previewExamQuestionImport(
  format: ExamQuestionTextFormat,
  text: string,
  opts: ExamImportPreviewOptions = {},
): ExamImportPreview {
  let deckName: string
  const cards: { card: CardLike; row: number; invalidErrors?: string[] }[] = []
  const invalid: { row: number; errors: string[] }[] = []
  if (format === 'anki-txt') {
    const deck = parseAnkiTxt(text)
    deckName = deck.name
    deck.cards.forEach((card, i) => cards.push({ card, row: i + 1 }))
  } else {
    let parsed: ReturnType<typeof parseHubDeckJson>
    try {
      parsed = parseHubDeckJson(text)
    } catch (err) {
      throw new ExamImportFormatError(err instanceof Error ? err.message : 'deck JSON is invalid')
    }
    deckName = parsed.name
    // `parseHubDeckJson` keeps the 1-based position of each card it refused; the
    // accepted ones are in order with those positions skipped.
    const refused = new Map(parsed.invalidCards.map((c) => [c.index, c.errors]))
    for (const index of parsed.invalidCardIndices) {
      invalid.push({ row: index, errors: refused.get(index) ?? [] })
    }
    const skip = new Set(parsed.invalidCardIndices)
    let next = 0
    for (let row = 1; next < parsed.cards.length; row++) {
      if (skip.has(row)) continue
      const hub = parsed.cards[next]!
      cards.push({ card: { format: hub.type, content: hub.content, tags: hub.tags }, row })
      next++
    }
  }

  const known = new Set(opts.existingStableIds ?? [])
  const seen = new Set<string>()
  const provenance: ExamQuestionProvenance = normaliseProvenance({
    source: 'deck_import',
    ref: opts.sourceRef ?? deckName,
    licenseNote: opts.licenseNote ?? '',
  })

  const rows: ExamImportPreviewRow[] = invalid.map((i) => ({
    row: i.row,
    status: 'invalid' as const,
    excerpt: '',
    reasonKey: 'exam.profile.import.row.invalid_card',
    reasonParams: { errors: i.errors.join('; ') },
  }))
  for (const { card, row } of cards) {
    const mapped = mapCard(card)
    if (mapped.unsupported !== undefined || mapped.draft === undefined) {
      rows.push({
        row,
        status: 'unsupported',
        excerpt: mapped.excerpt,
        reasonKey: 'exam.profile.import.row.unsupported_format',
        reasonParams: { format: mapped.unsupported ?? card.format },
      })
      continue
    }
    const stableId = importedStableId(mapped.draft.prompt, mapped.draft.payload)
    const draft: ExamQuestionDraft = { ...mapped.draft, stableId, provenance }
    const violations = validateExamQuestion(draft)
    if (violations.length > 0) {
      rows.push({
        row,
        status: 'invalid',
        excerpt: mapped.excerpt,
        reasonKey: 'exam.profile.import.row.invalid_question',
        reasonParams: { code: violations[0]!.code, count: violations.length },
      })
      continue
    }
    if (known.has(stableId) || seen.has(stableId)) {
      rows.push({
        row,
        status: 'duplicate',
        excerpt: mapped.excerpt,
        reasonKey: 'exam.profile.import.row.duplicate',
      })
      continue
    }
    seen.add(stableId)
    rows.push({ row, status: 'new', excerpt: mapped.excerpt, draft })
  }
  rows.sort((a, b) => a.row - b.row)

  const counts = { new: 0, duplicate: 0, invalid: 0, unsupported: 0, total: rows.length }
  for (const r of rows) counts[r.status]++
  return {
    format,
    fingerprint: importFingerprint(format, text, opts),
    deckName,
    counts,
    rows,
  }
}

/** Fingerprint of an import input: the text, the format and the options that change the result. */
export function importFingerprint(
  format: ExamQuestionTextFormat,
  text: string,
  opts: ExamImportPreviewOptions = {},
): string {
  return fnv1a64(
    canonicalJson({
      format,
      text,
      existing: [...(opts.existingStableIds ?? [])].sort(),
      licenseNote: opts.licenseNote ?? '',
      sourceRef: opts.sourceRef ?? '',
    }),
  )
}

/** The drafts a confirmed preview writes, in input order. */
export function previewNewDrafts(preview: ExamImportPreview): ExamQuestionDraft[] {
  return preview.rows.flatMap((r) => (r.status === 'new' && r.draft ? [r.draft] : []))
}
