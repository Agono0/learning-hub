/** Profile duplication and drafts from an attempt (spec 24/02 ARE-018): pure rules. */
import { describe, expect, it } from 'vitest'
import {
  COPY_NAME_MAX,
  COPY_PREFIX_AR,
  COPY_PREFIX_EN,
  EXAM_PROFILE_PRESETS,
  copyName,
  draftFromSnapshot,
  duplicateDraft,
  snapshotFor,
  validateExamProfile,
  type ExamProfileDraft,
} from '../src/exam-profiles'

const source = (): ExamProfileDraft => {
  const p = EXAM_PROFILE_PRESETS[0]!
  return {
    nameEn: p.nameEn,
    nameAr: p.nameAr,
    regionTag: p.regionTag,
    language: p.language,
    sourceNote: p.sourceNote,
    config: JSON.parse(JSON.stringify(p.config)),
  }
}

describe('duplicateDraft (ARE-018 rule 1)', () => {
  it('names the copy "copy of X" in English and the Arabic form in Arabic', () => {
    const src = source()
    const copy = duplicateDraft(src)
    expect(copy.nameEn).toBe(`${COPY_PREFIX_EN}${src.nameEn}`)
    expect(copy.nameAr).toBe(`${COPY_PREFIX_AR}${src.nameAr}`)
  })

  it('keeps the metadata and passes the same validation as the source', () => {
    const src = source()
    const copy = duplicateDraft(src)
    expect(copy.regionTag).toBe(src.regionTag)
    expect(copy.language).toBe(src.language)
    expect(copy.sourceNote).toBe(src.sourceNote)
    expect(validateExamProfile(copy)).toEqual([])
  })

  it('is independent: editing the copy leaves the source untouched', () => {
    const src = source()
    const before = JSON.stringify(src)
    const copy = duplicateDraft(src)
    copy.config.sections[0]!.nameEn = 'changed section'
    copy.config.timing.totalMinutes = 1
    copy.nameEn = 'changed'
    expect(JSON.stringify(src)).toBe(before)
  })

  it('shares no object with the source, so a copy of a copy is independent too', () => {
    const src = source()
    const copy = duplicateDraft(src)
    expect(copy.config).not.toBe(src.config)
    expect(copy.config.sections).not.toBe(src.config.sections)
    expect(copy.config.sections[0]).not.toBe(src.config.sections[0])
  })
})

describe('copyName (the 120 character limit)', () => {
  it('cuts a long name so the copy still fits the save limit', () => {
    const long = 'a'.repeat(COPY_NAME_MAX + 50)
    const out = copyName(long, COPY_PREFIX_EN)
    expect(out.length).toBe(COPY_NAME_MAX)
    expect(out.startsWith(COPY_PREFIX_EN)).toBe(true)
  })

  it('never splits a surrogate pair at the cut', () => {
    const emoji = '\u{1F4DA}'
    const name = 'a'.repeat(COPY_NAME_MAX - COPY_PREFIX_EN.length - 1) + emoji
    const out = copyName(name, COPY_PREFIX_EN)
    expect(out.length).toBeLessThanOrEqual(COPY_NAME_MAX)
    expect(out.endsWith(emoji)).toBe(false)
    expect(out).not.toMatch(/[\uD800-\uDBFF]$/)
  })

  it('trims the name and gives the bare prefix for a blank name', () => {
    expect(copyName('  Spring paper  ', COPY_PREFIX_EN)).toBe('Copy of Spring paper')
    expect(copyName('   ', COPY_PREFIX_EN)).toBe('Copy of')
  })
})

describe('draftFromSnapshot (ARE-018 rule 2)', () => {
  const meta = (src: ExamProfileDraft) => ({
    nameEn: 'From attempt 7',
    nameAr: 'من المحاولة 7',
    regionTag: src.regionTag,
    language: src.language,
    sourceNote: src.sourceNote,
  })

  it('rebuilds the config the attempt stored, not any other config', () => {
    const src = source()
    const text = snapshotFor(1, 3, src.config, '2026-06-01T00:00:00.000Z').configJson
    const made = draftFromSnapshot(text, meta(src))
    expect(made.ok).toBe(true)
    if (!made.ok) return
    expect(made.draft.config).toEqual(src.config)
    expect(made.draft.nameEn).toBe('From attempt 7')
    expect(validateExamProfile(made.draft)).toEqual([])
  })

  it('refuses text that is not JSON', () => {
    const src = source()
    expect(draftFromSnapshot('{not json', meta(src))).toEqual({
      ok: false,
      reason: 'snapshot_unreadable',
    })
  })

  it('refuses JSON that is not an object', () => {
    const src = source()
    expect(draftFromSnapshot('[1,2]', meta(src))).toEqual({
      ok: false,
      reason: 'snapshot_unreadable',
    })
    expect(draftFromSnapshot('null', meta(src))).toEqual({
      ok: false,
      reason: 'snapshot_unreadable',
    })
  })

  it('refuses a stored config that no longer passes the current validation', () => {
    const src = source()
    const broken = JSON.parse(JSON.stringify(src.config))
    broken.sections = []
    const text = JSON.stringify(broken)
    expect(draftFromSnapshot(text, meta(src))).toEqual({ ok: false, reason: 'snapshot_invalid' })
  })
})
