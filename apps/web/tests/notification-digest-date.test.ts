/**
 * The digest's "next run" date (unit C6): a learner's calendar and numeral choice reach it.
 *
 * The bug this pins: the panel called `toLocaleString` directly, so a reader who chose Hijri saw a
 * Gregorian date and one who chose Arabic-Indic digits saw Western ones. The test drives the exact
 * function the panel renders with, so a regression in the formatting path fails here.
 */
import { describe, expect, it } from 'vitest'
import { digestWhenLabel, isWorkspaceId } from '@/components/NotificationDigest'

/** A fixed instant: 2026-12-03T03:00:00Z. */
const INSTANT = Date.UTC(2026, 11, 3, 3, 0, 0)
const ARABIC_INDIC = /[\u0660-\u0669]/

describe('the digest date label', () => {
  it('renders Gregorian and Latin digits for an English reader', () => {
    const label = digestWhenLabel(INSTANT, 'en', 'gregorian', 'latn')
    expect(label).toContain('2026')
    expect(label).not.toMatch(ARABIC_INDIC)
  })

  it('renders the Hijri calendar when the reader chose it', () => {
    const label = digestWhenLabel(INSTANT, 'en', 'hijri', 'latn')
    expect(label).not.toContain('2026')
    expect(label).toMatch(/14\d\d/)
  })

  it('renders Arabic-Indic digits when the reader chose them', () => {
    const label = digestWhenLabel(INSTANT, 'ar', 'gregorian', 'arab')
    expect(label).toMatch(ARABIC_INDIC)
    expect(label).not.toContain('2026')
  })
})

describe('digest workspace id (#3386)', () => {
  it('accepts a ULID and refuses ids the prefs route would answer 400', () => {
    expect(isWorkspaceId('01HZX3K9Q2M8N5P7R4T6V0WABC')).toBe(true)
    for (const bad of [
      'pw-access-fixture',
      '',
      null,
      undefined,
      '01hzx3k9q2m8n5p7r4t6v0wabc',
      '01HZX3K9Q2M8N5P7R4T6V0WAB',
    ])
      expect(isWorkspaceId(bad)).toBe(false)
  })
})
