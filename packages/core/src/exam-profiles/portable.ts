/**
 * Portable profile documents (spec 24/01 ARE-009). Pure: no clock, no IO.
 *
 * A profile moves between workspaces as one JSON file with a `format` tag and a
 * `formatVersion`, so a teacher can back a format up, hand it to a colleague, or
 * publish it without an account on the other side. Two rules shape the code:
 *
 * - the document is built from a whitelist, so attempt data, ids and timestamps
 *   that belong to one workspace cannot ride along;
 * - import runs the same `validateExamProfile` as the editor, and returns every
 *   violation with its path instead of importing a partial paper.
 *
 * A file from a newer build is refused rather than read optimistically: the
 * config shape may have gained a field whose absence would silently change a
 * pass rule, and a profile is exactly the thing a learner is graded against.
 */
import type { ExamLanguage, ExamProfile, ExamProfileConfig, ExamProfileDraft } from './types'
import { canonicalJson } from './versions'
import { validateExamProfile, type ExamProfileViolation } from './validate'
import { EXAM_PROFILE_PRESETS } from './presets'
import {
  readDocumentCorpus,
  toPortablePassage,
  toPortableQuestion,
  type CorpusDocumentViolation,
  type PortablePassage,
  type PortableQuestion,
} from './portable-questions'

export * from './portable-questions'

/** The `format` tag every exported file carries. */
export const EXAM_PROFILE_FORMAT = 'lh-exam-profile'

/**
 * The document version this build writes and the newest one it reads. Version 2
 * adds the profile's authored questions and passages; a version 1 file (config
 * only) still reads, as a profile with no questions. A version 1 build refuses a
 * version 2 file rather than importing the paper and silently losing its questions.
 */
export const EXAM_PROFILE_FORMAT_VERSION = 2

/** File suffix, after the slug and the version. */
export const EXAM_PROFILE_FILE_SUFFIX = '.lh-exam-profile.json'

/** Longest slug taken from a profile name, so a filename stays reasonable. */
const MAX_SLUG_LENGTH = 60

/** The document as it sits in a file. Bilingual names, config, no attempt data. */
export interface ExamProfileDocument {
  format: typeof EXAM_PROFILE_FORMAT
  formatVersion: number
  nameEn: string
  nameAr: string
  regionTag: string
  language: ExamLanguage
  sourceNote: string
  config: ExamProfileConfig
  /**
   * The bundled preset this profile was copied from, when it was one. Import
   * re-links to the preset instead of presenting the copy as hand-built.
   */
  presetId: string | null
  /** Authored questions, newest revision, without ids or timestamps. Absent in a version 1 file. */
  questions?: PortableQuestion[]
  /** The passages those questions read from. Absent in a version 1 file. */
  passages?: PortablePassage[]
  /** ISO time the caller stamped the export with, when it passed one. */
  exportedAt?: string
}

/**
 * One reason an import was refused or a document was rejected. The shape is a
 * widening of `ExamProfileViolation` (a string code instead of the closed
 * union) so a paper violation and a document-shape violation can be listed
 * together, which is what the import report shows.
 */
export interface ExamProfileImportViolation {
  path: string
  code: string
  messageKey: string
  params?: Record<string, string | number>
}

/** Why a document never reached validation at all. */
export type ExamProfileImportRefusal =
  'not_an_object' | 'wrong_format' | 'format_version_invalid' | 'format_version_newer'

export interface ExamProfileImportSuccess {
  ok: true
  draft: ExamProfileDraft
  /** Questions and passages the document carried, already checked against the corpus rules. */
  questions: PortableQuestion[]
  passages: PortablePassage[]
  /** The bundled preset this document names, when this build ships it. */
  presetLink: string | null
  /** True when the document named a preset id this build does not ship. */
  presetLinkDropped: boolean
  violations: []
}

export interface ExamProfileImportFailure {
  ok: false
  /** `invalid_profile` when the document was read and the paper was rejected. */
  refusal: ExamProfileImportRefusal | 'invalid_profile'
  /** Catalog key for the refusal itself; violations carry their own keys. */
  messageKey: string
  params?: Record<string, string | number>
  /** Shape problems first, then paper problems. Empty for a pure refusal. */
  violations: ExamProfileImportViolation[]
}

export type ExamProfileImportResult = ExamProfileImportSuccess | ExamProfileImportFailure

export interface ExamProfileExportOptions {
  /** Stamped onto the document; never read from a clock here. */
  exportedAt?: string
  /** Live questions to carry. Omit to export the paper structure only. */
  questions?: readonly Parameters<typeof toPortableQuestion>[0][]
  /** Live passages those questions read from. */
  passages?: readonly Parameters<typeof toPortablePassage>[0][]
}

export interface ExamProfileImportOptions {
  /** Newest document version this build reads. Defaults to the current one. */
  supportedVersion?: number
  /** Preset ids to link against. Defaults to the bundled presets. */
  presetIds?: readonly string[]
}

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)

const isText = (v: unknown): v is string => typeof v === 'string'

const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)

const isBool = (v: unknown): v is boolean => typeof v === 'boolean'

/**
 * A slug that is safe in a filename and in a `content-disposition` header: ASCII
 * letters, digits and single dashes. A name with no ASCII left (an Arabic-only
 * name, say) falls back to `exam-profile` rather than exporting a header with
 * non-ASCII bytes in it.
 */
export function examProfileSlug(nameEn: string): string {
  const slug = nameEn
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, MAX_SLUG_LENGTH)
    .replace(/-+$/g, '')
  return slug === '' ? 'exam-profile' : slug
}

/** The download filename for one exported profile. */
export function examProfileFileName(profile: { nameEn: string; version?: number }): string {
  const version = typeof profile.version === 'number' ? profile.version : 1
  return `${examProfileSlug(profile.nameEn)}.v${version}${EXAM_PROFILE_FILE_SUFFIX}`
}

/**
 * The portable document for a profile or a draft. Built field by field on
 * purpose: a stored profile carries `id`, `version`, `archivedAt` and the
 * workspace it lives in, and none of those belong in a file someone emails.
 */
export function toExamProfileDocument(
  profile: ExamProfile | ExamProfileDraft,
  opts: ExamProfileExportOptions = {},
): ExamProfileDocument {
  const presetId = 'presetId' in profile && isText(profile.presetId) ? profile.presetId : null
  return {
    format: EXAM_PROFILE_FORMAT,
    formatVersion: EXAM_PROFILE_FORMAT_VERSION,
    nameEn: profile.nameEn,
    nameAr: profile.nameAr,
    regionTag: profile.regionTag,
    language: profile.language,
    sourceNote: profile.sourceNote,
    config: profile.config,
    presetId,
    ...(opts.questions !== undefined
      ? { questions: opts.questions.map(toPortableQuestion) }
      : {}),
    ...(opts.passages !== undefined ? { passages: opts.passages.map(toPortablePassage) } : {}),
    ...(opts.exportedAt !== undefined ? { exportedAt: opts.exportedAt } : {}),
  }
}

/** The document as file text: two-space JSON with a trailing newline. */
export function serializeExamProfileDocument(doc: ExamProfileDocument): string {
  return `${JSON.stringify(doc, null, 2)}\n`
}

/** The profile content of a document, ignoring the tag and the export stamp. */
function documentContent(doc: ExamProfileDocument): string {
  return canonicalJson({
    nameEn: doc.nameEn,
    nameAr: doc.nameAr,
    regionTag: doc.regionTag,
    language: doc.language,
    sourceNote: doc.sourceNote,
    config: doc.config,
    presetId: doc.presetId,
    questions: [...(doc.questions ?? [])].sort((a, b) => a.stableId.localeCompare(b.stableId)),
    passages: [...(doc.passages ?? [])].sort((a, b) => a.stableId.localeCompare(b.stableId)),
  })
}

/** True when two documents describe the same paper, ignoring tag and stamp. */
export function examProfileDocumentsEqual(a: ExamProfileDocument, b: ExamProfileDocument): boolean {
  return documentContent(a) === documentContent(b)
}

const shapeViolation = (
  path: string,
  params?: Record<string, string | number>,
): ExamProfileImportViolation => ({
  path,
  code: 'document_shape_invalid',
  messageKey: 'exam.profile.import.error.document_shape_invalid',
  ...(params !== undefined ? { params } : {}),
})

const isCount = (v: unknown): boolean =>
  (isNum(v) && Number.isInteger(v)) ||
  (isRecord(v) &&
    isNum(v.min) &&
    isNum(v.max) &&
    Number.isInteger(v.min) &&
    Number.isInteger(v.max))

function sectionShape(section: unknown, index: number): ExamProfileImportViolation[] {
  const path = `config.sections[${index}]`
  if (!isRecord(section)) return [shapeViolation(path)]
  const out: ExamProfileImportViolation[] = []
  if (!isText(section.id)) out.push(shapeViolation(`${path}.id`))
  if (!isText(section.nameEn) || !isText(section.nameAr)) out.push(shapeViolation(`${path}.name`))
  if (!isCount(section.count)) out.push(shapeViolation(`${path}.count`))
  if (section.minutes !== null && !isNum(section.minutes)) {
    out.push(shapeViolation(`${path}.minutes`))
  }
  if (!isBool(section.lockOnLeave)) out.push(shapeViolation(`${path}.lockOnLeave`))
  const mix = section.mix
  if (!Array.isArray(mix)) {
    out.push(shapeViolation(`${path}.mix`))
    return out
  }
  mix.forEach((entry, i) => {
    if (!isRecord(entry) || !isText(entry.type) || !isNum(entry.weight)) {
      out.push(shapeViolation(`${path}.mix[${i}]`))
    }
  })
  return out
}

function configShape(config: unknown): ExamProfileImportViolation[] {
  if (!isRecord(config)) return [shapeViolation('config')]
  const out: ExamProfileImportViolation[] = []
  const timing = config.timing
  if (!isRecord(timing)) {
    out.push(shapeViolation('config.timing'))
  } else {
    if (!isNum(timing.totalMinutes)) out.push(shapeViolation('config.timing.totalMinutes'))
    if (!isBool(timing.allowPause)) out.push(shapeViolation('config.timing.allowPause'))
    if (!isBool(timing.randomSectionOrder)) {
      out.push(shapeViolation('config.timing.randomSectionOrder'))
    }
  }

  const scoring = config.scoring
  if (!isRecord(scoring)) {
    out.push(shapeViolation('config.scoring'))
  } else {
    if (!isNum(scoring.pointsPerQuestion))
      out.push(shapeViolation('config.scoring.pointsPerQuestion'))
    if (!isNum(scoring.negativeFraction))
      out.push(shapeViolation('config.scoring.negativeFraction'))
    if (scoring.partialCredit !== 'none' && scoring.partialCredit !== 'per_part') {
      out.push(shapeViolation('config.scoring.partialCredit'))
    }
    if (scoring.sectionWeights !== null) {
      if (!isRecord(scoring.sectionWeights)) {
        out.push(shapeViolation('config.scoring.sectionWeights'))
      } else if (Object.values(scoring.sectionWeights).some((w) => !isNum(w))) {
        out.push(shapeViolation('config.scoring.sectionWeights'))
      }
    }
    if (scoring.passFraction !== null && !isNum(scoring.passFraction)) {
      out.push(shapeViolation('config.scoring.passFraction'))
    }
    if (!Array.isArray(scoring.bands)) {
      out.push(shapeViolation('config.scoring.bands'))
    } else {
      scoring.bands.forEach((band, i) => {
        if (
          !isRecord(band) ||
          !isText(band.nameEn) ||
          !isText(band.nameAr) ||
          !isNum(band.from) ||
          !isNum(band.to)
        ) {
          out.push(shapeViolation(`config.scoring.bands[${i}]`))
        }
      })
    }
  }

  if (!Array.isArray(config.sections)) {
    out.push(shapeViolation('config.sections'))
  } else {
    config.sections.forEach((section, i) => {
      out.push(...sectionShape(section, i))
    })
  }

  if (config.offlineAllowed !== undefined && !isBool(config.offlineAllowed)) {
    out.push(shapeViolation('config.offlineAllowed'))
  }
  return out
}

/**
 * Rebuild a config from only the fields the model has. A document is untrusted
 * input: an extra key inside a section (an answer key, say) must not reach the
 * database just because it rode along in the file.
 */
function normalizeConfig(raw: Record<string, unknown>): ExamProfileConfig {
  const timing = raw.timing as Record<string, unknown>
  const scoring = raw.scoring as Record<string, unknown>
  const sections = raw.sections as Record<string, unknown>[]
  const weights = scoring.sectionWeights
  return {
    timing: {
      totalMinutes: timing.totalMinutes as number,
      allowPause: timing.allowPause as boolean,
      randomSectionOrder: timing.randomSectionOrder as boolean,
    },
    scoring: {
      pointsPerQuestion: scoring.pointsPerQuestion as number,
      negativeFraction: scoring.negativeFraction as number,
      partialCredit: scoring.partialCredit as ExamProfileConfig['scoring']['partialCredit'],
      sectionWeights:
        weights === null || weights === undefined
          ? null
          : { ...(weights as Record<string, number>) },
      passFraction: (scoring.passFraction ?? null) as number | null,
      bands: (scoring.bands as Record<string, unknown>[]).map((band) => ({
        nameEn: band.nameEn as string,
        nameAr: band.nameAr as string,
        from: band.from as number,
        to: band.to as number,
      })),
    },
    sections: sections.map((section) => {
      const count = section.count
      const mix = section.mix as Record<string, unknown>[]
      return {
        id: section.id as string,
        nameEn: section.nameEn as string,
        nameAr: section.nameAr as string,
        count:
          typeof count === 'number'
            ? count
            : {
                min: (count as { min: number; max: number }).min,
                max: (count as { min: number; max: number }).max,
              },
        minutes: (section.minutes ?? null) as number | null,
        mix: mix.map((entry) => ({ type: entry.type as string, weight: entry.weight as number })),
        lockOnLeave: section.lockOnLeave as boolean,
      }
    }),
    ...(raw.offlineAllowed === undefined ? {} : { offlineAllowed: raw.offlineAllowed as boolean }),
  }
}

/**
 * Read a document (already JSON-parsed) into a draft, or say why not.
 *
 * Order is deliberate and total: tag, then version, then shape, then the paper
 * rules the editor runs. A newer file is refused before its config is looked
 * at, because a field this build does not know about is the reason to stop, not
 * a detail to skip. Unknown extra keys are dropped rather than stored.
 */
export function importExamProfileDocument(
  raw: unknown,
  opts: ExamProfileImportOptions = {},
): ExamProfileImportResult {
  if (!isRecord(raw)) {
    return {
      ok: false,
      refusal: 'not_an_object',
      messageKey: 'exam.profile.import.refusal.not_an_object',
      violations: [],
    }
  }
  if (raw.format !== EXAM_PROFILE_FORMAT) {
    return {
      ok: false,
      refusal: 'wrong_format',
      messageKey: 'exam.profile.import.refusal.wrong_format',
      params: { expected: EXAM_PROFILE_FORMAT, found: isText(raw.format) ? raw.format : '' },
      violations: [],
    }
  }
  const supported = opts.supportedVersion ?? EXAM_PROFILE_FORMAT_VERSION
  const version = raw.formatVersion
  if (!isNum(version) || !Number.isInteger(version) || version < 1) {
    return {
      ok: false,
      refusal: 'format_version_invalid',
      messageKey: 'exam.profile.import.refusal.format_version_invalid',
      params: { supported },
      violations: [],
    }
  }
  if (version > supported) {
    return {
      ok: false,
      refusal: 'format_version_newer',
      messageKey: 'exam.profile.import.refusal.format_version_newer',
      params: { found: version, supported },
      violations: [],
    }
  }

  const shape: ExamProfileImportViolation[] = []
  if (!isText(raw.nameEn) || !isText(raw.nameAr)) shape.push(shapeViolation('name'))
  if (!isText(raw.regionTag)) shape.push(shapeViolation('regionTag'))
  if (raw.language !== 'en' && raw.language !== 'ar') shape.push(shapeViolation('language'))
  if (!isText(raw.sourceNote)) shape.push(shapeViolation('sourceNote'))
  if (raw.presetId !== undefined && raw.presetId !== null && !isText(raw.presetId)) {
    shape.push(shapeViolation('presetId'))
  }
  shape.push(...configShape(raw.config))
  if (shape.length > 0) {
    return {
      ok: false,
      refusal: 'invalid_profile',
      messageKey: 'exam.profile.import.error.invalid_profile',
      violations: shape,
    }
  }

  // Shape is complete, so the draft below is well-typed and the paper rules can run.
  const draft: ExamProfileDraft = {
    nameEn: raw.nameEn as string,
    nameAr: raw.nameAr as string,
    regionTag: raw.regionTag as string,
    language: raw.language as ExamLanguage,
    sourceNote: raw.sourceNote as string,
    config: normalizeConfig(raw.config as Record<string, unknown>),
  }
  const paper: ExamProfileViolation[] = validateExamProfile(draft)
  const corpus = readDocumentCorpus(raw)
  const corpusViolations: CorpusDocumentViolation[] = corpus.ok ? [] : corpus.violations
  if (paper.length > 0 || corpusViolations.length > 0) {
    return {
      ok: false,
      refusal: 'invalid_profile',
      messageKey: 'exam.profile.import.error.invalid_profile',
      violations: [...paper, ...corpusViolations],
    }
  }
  if (!corpus.ok) throw new Error('unreachable: corpus violations were returned above')

  const known = opts.presetIds ?? EXAM_PROFILE_PRESETS.map((p) => p.id)
  const named = isText(raw.presetId) ? raw.presetId : null
  const presetLink = named !== null && known.includes(named) ? named : null
  return {
    ok: true,
    draft,
    questions: corpus.corpus.questions,
    passages: corpus.corpus.passages,
    presetLink,
    presetLinkDropped: named !== null && presetLink === null,
    violations: [],
  }
}

// ─── a learner's own exam data (spec 24/25 ARE-242) ─────────────────────────

/** The `format` tag on a full export of one profile and the learner's sittings of it. */
export const EXAM_DATA_FORMAT = 'lh-exam-data'

/** File suffix for that export. */
export const EXAM_DATA_FILE_SUFFIX = '.lh-exam-data.json'

/** One closed sitting as the data export carries it: results and answers, never the paper. */
export interface ExamDataSitting {
  status: 'submitted' | 'expired'
  startedAt: string
  submittedAt: string | null
  /** True for a one-section drill, so a reader can tell practice from a sitting of the paper. */
  drill: boolean
  fraction: number | null
  passed: boolean | null
  bandNameEn: string | null
  bandNameAr: string | null
  answers: { value: string | number | null; savedAtMs: number; changes?: number; cardId: number }[]
}

export interface ExamDataDocument {
  format: typeof EXAM_DATA_FORMAT
  formatVersion: 1
  /** The profile and its questions, in the same document `lh-exam-profile` files use. */
  profile: ExamProfileDocument
  /** Closed sittings, oldest first. A sitting still open has no result and is left out. */
  sittings: ExamDataSitting[]
  exportedAt?: string
}

/**
 * Build the data export. Sittings still running are dropped here, in core, so no route can
 * forget to: an open sitting's stored paper holds the answer key, and a half-finished sitting
 * is not data a learner can use elsewhere.
 */
export function buildExamDataDocument(input: {
  profile: ExamProfileDocument
  sittings: readonly (Omit<ExamDataSitting, 'status'> & {
    status: ExamDataSitting['status'] | 'running'
  })[]
  exportedAt?: string
}): ExamDataDocument {
  const sittings = input.sittings
    .filter((s): s is ExamDataSitting => s.status !== 'running')
    .map((s) => ({
      status: s.status,
      startedAt: s.startedAt,
      submittedAt: s.submittedAt,
      drill: s.drill,
      fraction: s.fraction,
      passed: s.passed,
      bandNameEn: s.bandNameEn,
      bandNameAr: s.bandNameAr,
      answers: s.answers.map((a) => ({
        cardId: a.cardId,
        value: a.value,
        savedAtMs: a.savedAtMs,
        ...(a.changes === undefined ? {} : { changes: a.changes }),
      })),
    }))
    .sort((a, b) => a.startedAt.localeCompare(b.startedAt))
  return {
    format: EXAM_DATA_FORMAT,
    formatVersion: 1,
    profile: input.profile,
    sittings,
    ...(input.exportedAt !== undefined ? { exportedAt: input.exportedAt } : {}),
  }
}

/** Download name for the data export. */
export function examDataFileName(profile: { nameEn: string }): string {
  return `${examProfileSlug(profile.nameEn)}${EXAM_DATA_FILE_SUFFIX}`
}
