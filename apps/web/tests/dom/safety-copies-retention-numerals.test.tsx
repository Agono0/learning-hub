/**
 * The retention line follows the reader's numerals (the panel's other numbers already did).
 *
 * `SAFETY_STRINGS.keep` carried a literal `3` in both languages, so a reader on `arab` saw
 * "نحتفظ بأحدث 3 نسخ" next to "منذ ٤٧ د · ٢ ك.ب" - the age and size in their numerals, the count in
 * Latin. The line is now a `{n}` template filled with `SAFETY_KEEP` through the panel's own number
 * formatter, which reads `language.numerals`.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render } from '@testing-library/react'

const snapshot = {
  id: 'snap-20261203T001200123Z',
  reason: 'restore' as const,
  takenAt: '2026-12-03T00:12:00.123Z',
  bytes: 2048,
}

beforeEach(() => {
  cleanup()
  window.localStorage.setItem('language.locale', JSON.stringify('ar'))
  window.localStorage.setItem('language.numerals', JSON.stringify('arab'))
})

afterEach(() => {
  window.localStorage.clear()
  vi.clearAllMocks()
})

describe('the safety copies retention line', () => {
  it('writes the count in the reader numerals, not as a literal', async () => {
    const { SafetyCopiesPanel } = await import('../../src/components/backup/SafetyCopiesPanel')
    render(
      <SafetyCopiesPanel
        locale="ar"
        snapshots={[snapshot]}
        now={new Date('2026-12-03T01:00:00.000Z')}
        onRestore={() => {}}
      />,
    )
    const text = document.body.textContent ?? ''
    expect(text).toContain('\u0663')
    expect(text).not.toContain('3')
  })
})
