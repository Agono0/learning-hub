/**
 * Portable profile documents (spec 24/01 ARE-009): a document carries the
 * format tag, its version, the config and both names; import runs the editor's
 * own rules; a newer file is refused; a preset-linked file re-links.
 */
import { describe, expect, it } from 'vitest'
import {
  EXAM_PROFILE_FILE_SUFFIX,
  EXAM_PROFILE_FORMAT,
  EXAM_PROFILE_FORMAT_VERSION,
  EXAM_PROFILE_PRESETS,
  examProfileDocumentsEqual,
  examProfileFileName,
  examProfileSlug,
  findPreset,
  importExamProfileDocument,
  serializeExamProfileDocument,
  toExamProfileDocument,
  validateExamProfile,
  type ExamProfile,
  type ExamProfileConfig,
  type ExamProfileDocument,
  type ExamProfileDraft,
  type ExamSection,
} from '../src/exam-profiles'

const section = (over: Partial<ExamSection> = {}): ExamSection => ({
  id: 'mcq',
  nameEn: 'Multiple choice',
  nameAr: 'اختيار من متعدد',
  count: 10,
  minutes: null,
  mix: [{ type: 'mcq', weight: 1 }],
  lockOnLeave: false,
  ...over,
})

const config = (over: Partial<ExamProfileConfig> = {}): ExamProfileConfig => ({
  timing: { totalMinutes: 30, allowPause: false, randomSectionOrder: false },
  scoring: {
    pointsPerQuestion: 1,
    negativeFraction: 0,
    partialCredit: 'none',
    sectionWeights: null,
    passFraction: null,
    bands: [],
  },
  sections: [section()],
  ...over,
})

const draft = (over: Partial<ExamProfileDraft> = {}): ExamProfileDraft => ({
  nameEn: 'My paper',
  nameAr: 'ورقتي',
  regionTag: 'any',
  language: 'ar',
  sourceNote: '',
  config: config(),
  ...over,
})

/** A stored profile, the way the repo hands one to the export route. */
const stored = (over: Partial<ExamProfile> = {}): ExamProfile => ({
  ...draft(),
  id: 7,
  version: 3,
  origin: 'user',
  presetId: null,
  archivedAt: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-02T00:00:00.000Z',
  ...over,
})

/** The five shapes an export has to survive: presets, bands, weights, ranges, offline. */
const FIXTURES: ExamProfileDraft[] = [
  {
    ...draft(),
    ...findPreset('proposal-arabic-mcq')!,
    config: findPreset('proposal-arabic-mcq')!.config,
  },
  {
    ...draft(),
    ...findPreset('proposal-arabic-mixed-negative')!,
    config: findPreset('proposal-arabic-mixed-negative')!.config,
  },
  draft({
    nameEn: 'Weighted paper',
    config: config({
      scoring: {
        pointsPerQuestion: 2,
        negativeFraction: 0.25,
        partialCredit: 'per_part',
        sectionWeights: { mcq: 0.6, written: 0.4 },
        passFraction: 0.6,
        bands: [
          { nameEn: 'Fail', nameAr: 'راسب', from: 0, to: 0.6 },
          { nameEn: 'Pass', nameAr: 'ناجح', from: 0.6, to: 1 },
        ],
      },
      sections: [
        section({ id: 'mcq', count: 12 }),
        section({ id: 'written', nameEn: 'Written', nameAr: 'تحريري', count: 4, minutes: null }),
      ],
    }),
  }),
  draft({
    nameEn: 'Range paper',
    config: config({
      timing: { totalMinutes: 45, allowPause: true, randomSectionOrder: true },
      sections: [
        section({ id: 'first', count: { min: 5, max: 8 }, minutes: 20 }),
        section({ id: 'second', count: { min: 2, max: 4 }, minutes: 25 }),
      ],
    }),
  }),
  draft({
    nameEn: 'Offline paper',
    config: config({ offlineAllowed: false }),
  }),
]

const roundTrip = (d: ExamProfileDraft): ExamProfileDocument => {
  const doc = toExamProfileDocument(d)
  const back = importExamProfileDocument(JSON.parse(serializeExamProfileDocument(doc)))
  expect(back.ok).toBe(true)
  if (!back.ok) throw new Error('unreachable')
  return toExamProfileDocument(back.draft)
}

describe('the document (ARE-009 rule 1)', () => {
  it('round-trips all five fixture shapes without changing the paper', () => {
    for (const fixture of FIXTURES) {
      const doc = toExamProfileDocument(fixture)
      expect(validateExamProfile(fixture)).toEqual([])
      expect(examProfileDocumentsEqual(roundTrip(fixture), doc)).toBe(true)
    }
  })

  it('carries the format tag and the current version', () => {
    const doc = toExamProfileDocument(draft())
    expect(doc.format).toBe(EXAM_PROFILE_FORMAT)
    expect(doc.formatVersion).toBe(EXAM_PROFILE_FORMAT_VERSION)
  })

  it('carries both names, the region tag and the source note', () => {
    const d = draft({
      nameEn: 'Paper',
      nameAr: 'ورقة',
      regionTag: 'eg-secondary',
      sourceNote: 'from the syllabus',
    })
    const doc = toExamProfileDocument(d)
    expect([doc.nameEn, doc.nameAr, doc.regionTag, doc.sourceNote]).toEqual([
      'Paper',
      'ورقة',
      'eg-secondary',
      'from the syllabus',
    ])
  })

  it('never carries attempt data, ids or workspace stamps', () => {
    const p = stored({
      origin: 'preset',
      presetId: 'proposal-arabic-mcq',
      // Fields a caller might hand in by mistake: none may reach the file.
      ...({ attempts: [{ id: 1, fraction: 0.4 }], score: 0.4, workspaceId: 'ws-a' } as object),
    } as Partial<ExamProfile>)
    const doc = toExamProfileDocument(p) as unknown as Record<string, unknown>
    expect(Object.keys(doc).sort()).toEqual(
      [
        'config',
        'format',
        'formatVersion',
        'language',
        'nameAr',
        'nameEn',
        'presetId',
        'regionTag',
        'sourceNote',
      ].sort(),
    )
    expect(JSON.stringify(doc)).not.toContain('attempt')
  })

  it('stamps exportedAt only when the caller supplies one', () => {
    expect(toExamProfileDocument(draft()).exportedAt).toBeUndefined()
    expect(
      toExamProfileDocument(draft(), { exportedAt: '2026-03-01T10:00:00.000Z' }).exportedAt,
    ).toBe('2026-03-01T10:00:00.000Z')
  })

  it('serializes as two-space JSON with a trailing newline', () => {
    const text = serializeExamProfileDocument(toExamProfileDocument(draft()))
    expect(text.endsWith('}\n')).toBe(true)
    expect(text.split('\n')[1]).toBe('  "format": "lh-exam-profile",')
  })
})

describe('the filename', () => {
  it('slugs the English name and appends the version and the suffix', () => {
    expect(examProfileFileName({ nameEn: 'Arabic multiple-choice paper', version: 2 })).toBe(
      `arabic-multiple-choice-paper.v2${EXAM_PROFILE_FILE_SUFFIX}`,
    )
  })

  it('falls back to exam-profile when the name has no ASCII left', () => {
    // A real Arabic name, with tatweel and diacritics: the header must stay ASCII.
    expect(examProfileSlug('ورقة اختيار من متعدد')).toBe('exam-profile')
    expect(examProfileFileName({ nameEn: 'ورقة اختبار', version: 1 })).toBe(
      `exam-profile.v1${EXAM_PROFILE_FILE_SUFFIX}`,
    )
  })

  it('collapses runs and trims the edges', () => {
    expect(examProfileSlug('  Math / Science  ')).toBe('math-science')
    expect(examProfileSlug('---')).toBe('exam-profile')
  })

  it('keeps a long name inside the slug limit', () => {
    expect(examProfileSlug('a'.repeat(200)).length).toBe(60)
  })
})

describe('import refusals (ARE-009 rule 3)', () => {
  const doc = () => JSON.parse(serializeExamProfileDocument(toExamProfileDocument(draft())))

  it('refuses anything that is not an object, without inventing violations', () => {
    for (const raw of [null, 'a string', 42, [doc()]]) {
      const r = importExamProfileDocument(raw)
      expect(r.ok).toBe(false)
      if (r.ok) continue
      expect(r.refusal).toBe('not_an_object')
      expect(r.violations).toEqual([])
    }
  })

  it('refuses a document whose format tag is not ours', () => {
    const r = importExamProfileDocument({ ...doc(), format: 'lh-exam-profile-v2' })
    expect(r.ok).toBe(false)
    if (r.ok) return
    expect(r.refusal).toBe('wrong_format')
    expect(r.params).toEqual({ expected: EXAM_PROFILE_FORMAT, found: 'lh-exam-profile-v2' })
  })

  it('refuses a version that is not a positive integer', () => {
    for (const formatVersion of [0, -1, 1.5, '1', null, undefined]) {
      const r = importExamProfileDocument({ ...doc(), formatVersion })
      expect(r.ok).toBe(false)
      if (r.ok) continue
      expect(r.refusal).toBe('format_version_invalid')
      expect(r.violations).toEqual([])
    }
  })

  it('refuses a newer version with both numbers named, before reading the config', () => {
    const r = importExamProfileDocument({
      ...doc(),
      formatVersion: EXAM_PROFILE_FORMAT_VERSION + 1,
      config: { unknownFutureShape: true },
    })
    expect(r.ok).toBe(false)
    if (r.ok) return
    expect(r.refusal).toBe('format_version_newer')
    expect(r.params).toEqual({
      found: EXAM_PROFILE_FORMAT_VERSION + 1,
      supported: EXAM_PROFILE_FORMAT_VERSION,
    })
    expect(r.messageKey).toBe('exam.profile.import.refusal.format_version_newer')
  })

  it('reads a newer version only when the caller says this build supports it', () => {
    const r = importExamProfileDocument({ ...doc(), formatVersion: 2 }, { supportedVersion: 2 })
    expect(r.ok).toBe(true)
  })
})

describe('import validation (ARE-009 rule 2)', () => {
  const doc = () => JSON.parse(serializeExamProfileDocument(toExamProfileDocument(draft())))

  it('lists a missing config instead of throwing', () => {
    const r = importExamProfileDocument({ ...doc(), config: undefined })
    expect(r.ok).toBe(false)
    if (r.ok) return
    expect(r.refusal).toBe('invalid_profile')
    expect(r.violations.map((v) => v.path)).toEqual(['config'])
  })

  it('lists a wrong-typed field at its own path', () => {
    const raw = doc()
    raw.config.sections[0].count = '10'
    const r = importExamProfileDocument(raw)
    expect(r.ok).toBe(false)
    if (r.ok) return
    expect(r.violations).toEqual([
      expect.objectContaining({
        path: 'config.sections[0].count',
        code: 'document_shape_invalid',
        messageKey: 'exam.profile.import.error.document_shape_invalid',
      }),
    ])
  })

  it('lists a missing Arabic name as a shape problem, not a paper problem', () => {
    const raw = doc()
    delete raw.nameAr
    const r = importExamProfileDocument(raw)
    expect(r.ok).toBe(false)
    if (r.ok) return
    expect(r.violations.map((v) => [v.path, v.code])).toEqual([['name', 'document_shape_invalid']])
  })

  it('runs the editor rules and returns their codes for a well-shaped but invalid paper', () => {
    const raw = doc()
    // Section clocks that do not add up to the total: a paper rule, not a shape rule.
    raw.config.timing.totalMinutes = 60
    raw.config.sections[0].minutes = 20
    const r = importExamProfileDocument(raw)
    expect(r.ok).toBe(false)
    if (r.ok) return
    expect(r.violations.map((v) => v.code)).toEqual(['section_minutes_not_total'])
    expect(r.violations[0].messageKey).toBe('exam.profile.error.section_minutes_not_total')
  })

  it('returns every violation, not the first, and imports nothing', () => {
    const raw = doc()
    raw.nameEn = ''
    raw.nameAr = ' '
    raw.config.sections = []
    raw.config.timing.totalMinutes = 2
    const r = importExamProfileDocument(raw)
    expect(r.ok).toBe(false)
    if (r.ok) return
    expect(r.violations.map((v) => v.code)).toEqual([
      'name_missing',
      'no_sections',
      'timing_total_invalid',
    ])
    expect('draft' in r).toBe(false)
  })

  it('drops keys it does not know instead of storing them', () => {
    const raw = doc()
    raw.answers = [{ cardId: 1, value: 'x' }]
    raw.config.sections[0].answerKey = 'B'
    const r = importExamProfileDocument(raw)
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(JSON.stringify(r.draft)).not.toContain('answerKey')
    expect(Object.keys(r.draft).sort()).toEqual(
      ['config', 'language', 'nameAr', 'nameEn', 'regionTag', 'sourceNote'].sort(),
    )
  })
})

describe('preset linking (ARE-009 rule 4)', () => {
  const doc = () => JSON.parse(serializeExamProfileDocument(toExamProfileDocument(draft())))

  it('links a document that names a bundled preset', () => {
    const r = importExamProfileDocument({ ...doc(), presetId: 'proposal-arabic-mcq' })
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.presetLink).toBe('proposal-arabic-mcq')
    expect(r.presetLinkDropped).toBe(false)
  })

  it('drops an unknown preset id and says it did, rather than failing the import', () => {
    const r = importExamProfileDocument({ ...doc(), presetId: 'proposal-retired-shape' })
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.presetLink).toBeNull()
    expect(r.presetLinkDropped).toBe(true)
  })

  it('links against the caller preset list when one is given', () => {
    const r = importExamProfileDocument(
      { ...doc(), presetId: 'proposal-arabic-mcq' },
      { presetIds: [] },
    )
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.presetLink).toBeNull()
    expect(r.presetLinkDropped).toBe(true)
  })

  it('exports the preset link a stored preset copy carries', () => {
    const doc2 = toExamProfileDocument(
      stored({ origin: 'preset', presetId: 'proposal-timed-sections' }),
    )
    expect(doc2.presetId).toBe('proposal-timed-sections')
    expect(EXAM_PROFILE_PRESETS.some((p) => p.id === doc2.presetId)).toBe(true)
  })
})

describe('Arabic content survives the file (24/01 Arabic and RTL)', () => {
  it('keeps tatweel, diacritics and hamza exactly', () => {
    const nameAr = 'وَرَقَةُ الاخْتِبَارِ النِّهَائِيّـــة'
    const bandAr = 'مُرْتَفِع'
    const d = draft({
      nameEn: 'Final paper',
      nameAr,
      config: config({
        scoring: {
          pointsPerQuestion: 1,
          negativeFraction: 0,
          partialCredit: 'none',
          sectionWeights: null,
          passFraction: 0.5,
          bands: [
            { nameEn: 'Low', nameAr: 'مُنْخَفِض', from: 0, to: 0.5 },
            { nameEn: 'High', nameAr: bandAr, from: 0.5, to: 1 },
          ],
        },
      }),
    })
    const back = importExamProfileDocument(
      JSON.parse(serializeExamProfileDocument(toExamProfileDocument(d))),
    )
    expect(back.ok).toBe(true)
    if (!back.ok) return
    expect(back.draft.nameAr).toBe(nameAr)
    expect(back.draft.config.scoring.bands[1].nameAr).toBe(bandAr)
    // The diacritics are still there: the file did not normalise them away.
    expect(back.draft.nameAr).toContain('\u064e')
    expect(back.draft.nameAr).toContain('\u0640')
  })

  it('keeps a mixed-direction name with Latin and Arabic in order', () => {
    const nameAr = 'ورقة Math 101 النهائية'
    const back = importExamProfileDocument(
      JSON.parse(serializeExamProfileDocument(toExamProfileDocument(draft({ nameAr })))),
    )
    expect(back.ok).toBe(true)
    if (!back.ok) return
    expect(back.draft.nameAr).toBe(nameAr)
  })
})
