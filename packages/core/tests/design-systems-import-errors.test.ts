/** Import failure classes and recovery (MKT-305). */
import { describe, expect, it } from 'vitest'
import {
  IMPORT_ERRORS,
  NEXT_STEP_KEY,
  applyImport,
  classifyImportFailure,
  copyDetails,
  detailsAreClean,
  failureCount,
  importedDraft,
  tallyFailure,
  type ImportInput,
} from '../src/design-systems/import-errors'

const clean: ImportInput = {
  readable: true,
  version: 1,
  supportedVersions: [1],
  bytes: 1_000,
  maxBytes: 32 * 1024,
  issues: [],
  failingPairs: [],
  missingFonts: [],
  missingAssets: [],
}

describe('failure classes', () => {
  it('names every class with a next step', () => {
    expect(IMPORT_ERRORS).toHaveLength(7)
    for (const errorClass of IMPORT_ERRORS) expect(NEXT_STEP_KEY[errorClass]).toMatch(/^design\./)
  })

  it('passes a clean import', () => {
    expect(classifyImportFailure(clean)).toBe(null)
  })

  it('calls an unreadable payload unreadable before anything else', () => {
    const failure = classifyImportFailure({ ...clean, readable: false, bytes: 99_999 })
    expect(failure?.errorClass).toBe('unreadable')
  })

  it('refuses a payload over the cap', () => {
    expect(classifyImportFailure({ ...clean, bytes: 40_000 })?.errorClass).toBe('too_large')
  })

  it('refuses a newer document version', () => {
    expect(classifyImportFailure({ ...clean, version: 2 })?.errorClass).toBe('wrong_version')
    expect(classifyImportFailure({ ...clean, version: null })?.errorClass).toBe('wrong_version')
  })

  it('points at the field a schema failure names', () => {
    const failure = classifyImportFailure({
      ...clean,
      issues: [{ path: 'seeds.dark.--hub-bg' }],
    })
    expect(failure).toEqual({
      errorClass: 'schema',
      nextStepKey: NEXT_STEP_KEY.schema,
      path: 'seeds.dark.--hub-bg',
    })
  })

  it('refuses a design that fails contrast before it refuses a font', () => {
    expect(
      classifyImportFailure({ ...clean, failingPairs: ['text on bg'], missingFonts: ['Inter'] })
        ?.errorClass,
    ).toBe('contrast')
  })

  it('refuses a missing asset last', () => {
    expect(classifyImportFailure({ ...clean, missingAssets: ['logo.png'] })?.errorClass).toBe(
      'missing_asset',
    )
  })
})

describe('atomicity', () => {
  it('writes nothing when any check fails', () => {
    const failure = classifyImportFailure({ ...clean, failingPairs: ['text on bg'] })
    expect(applyImport(failure)).toEqual({ written: false, failure })
  })

  it('writes only when every check passed', () => {
    expect(applyImport(null)).toEqual({ written: true, failure: null })
  })
})

describe('a missing font', () => {
  it('imports as a draft that cannot be activated', () => {
    expect(importedDraft(['Inter'])).toEqual({
      state: 'draft',
      activatable: false,
      warning: 'missing_font',
      fallbackApplied: true,
    })
  })

  it('imports ready when every font is available', () => {
    expect(importedDraft([])).toEqual({
      state: 'ready',
      activatable: true,
      warning: null,
      fallbackApplied: false,
    })
  })
})

describe('copied details', () => {
  it('carry the item id, version, class and path only', () => {
    const text = copyDetails({
      itemId: 'calm-exams',
      version: 3,
      errorClass: 'schema',
      path: 'seeds.dark.--hub-bg',
    })
    expect(text).toBe('item=calm-exams\nversion=3\nerror=schema\npath=seeds.dark.--hub-bg')
    expect(detailsAreClean(text)).toBe(true)
  })

  it('says unknown when the version could not be read', () => {
    expect(
      copyDetails({ itemId: 'x', version: null, errorClass: 'unreadable', path: null }),
    ).toContain('version=unknown')
  })

  it('catches a caller that appends personal data', () => {
    expect(detailsAreClean('item=x\nauthor=Ahmed')).toBe(false)
    expect(detailsAreClean('item=x\ndeviceId=abc')).toBe(false)
  })
})

describe('repeat failures', () => {
  it('counts the same file twice', () => {
    const once = tallyFailure([], 'fp-1')
    const twice = tallyFailure(once, 'fp-1')
    expect(failureCount(twice, 'fp-1')).toBe(2)
    expect(once).toEqual([{ fingerprint: 'fp-1', count: 1 }])
  })

  it('keeps different files apart', () => {
    const tallies = tallyFailure(tallyFailure([], 'fp-1'), 'fp-2')
    expect(failureCount(tallies, 'fp-2')).toBe(1)
    expect(failureCount(tallies, 'fp-1')).toBe(1)
    expect(failureCount(tallies, 'fp-3')).toBe(0)
  })
})
