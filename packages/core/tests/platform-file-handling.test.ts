import { describe, expect, it } from 'vitest'
import {
  EXPORT_NAME_MAX_LENGTH,
  PICKER_PER_PLATFORM,
  appleHandoffInScope,
  customFileBrowser,
  defaultExportName,
  failedImportChangesState,
  handoffOfferStyle,
  handoffPayload,
  importAllowed,
  newerFormatSurface,
  pickedFileUsage,
  sanitizeExportName,
  vanishedSourceSurface,
} from '../src/platform-file-handling'

describe('pickers', () => {
  it('uses native pickers everywhere, never a custom browser (PLAT-244)', () => {
    expect(PICKER_PER_PLATFORM.android).toBe('document-picker')
    expect(PICKER_PER_PLATFORM.web).toBe('file-input')
    expect(customFileBrowser()).toBe(false)
  })

  it('copies picked files into app storage and names vanished sources (PLAT-244)', () => {
    expect(pickedFileUsage()).toBe('copy-into-app-storage')
    expect(vanishedSourceSurface()).toBe('named-error-with-repick')
  })
})

describe('export naming', () => {
  it('sanitizes forbidden characters, keeps non-ASCII and caps length (PLAT-245)', () => {
    expect(sanitizeExportName('a/b:c*d?e')).toBe('a-b-c-d-e')
    expect(sanitizeExportName('ملاحظات عربية')).toBe('ملاحظات عربية')
    expect(sanitizeExportName('spaces stay fine')).toBe('spaces stay fine')
    expect(sanitizeExportName('x'.repeat(150))).toHaveLength(EXPORT_NAME_MAX_LENGTH)
    expect(EXPORT_NAME_MAX_LENGTH).toBe(100)
  })

  it('carries an ISO date in the default name (PLAT-245 rule 4)', () => {
    expect(defaultExportName('vault', new Date('2026-12-01T10:00:00Z'))).toBe('vault-2026-12-01')
  })
})

describe('imports and handoff', () => {
  it('validates before writing and changes nothing on failure (PLAT-246)', () => {
    expect(importAllowed({ formatVersionOk: true, schemaOk: true, sizeOk: true })).toBe(true)
    expect(importAllowed({ formatVersionOk: false, schemaOk: true, sizeOk: true })).toBe(false)
    expect(importAllowed({ formatVersionOk: true, schemaOk: false, sizeOk: true })).toBe(false)
    expect(importAllowed({ formatVersionOk: true, schemaOk: true, sizeOk: false })).toBe(false)
    expect(failedImportChangesState()).toBe(false)
    expect(newerFormatSurface()).toBe('update-required')
  })

  it('keeps handoff passive and reference-only (PLAT-204)', () => {
    expect(appleHandoffInScope()).toBe(false)
    expect(handoffOfferStyle()).toBe('passive-row')
    expect(handoffPayload()).toBe('item-reference-only')
  })
})
