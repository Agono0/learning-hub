import { readFileSync } from 'node:fs'

import { describe, expect, it } from 'vitest'

describe('the preset picker shows the Arabic note in an Arabic UI', () => {
  const studio = readFileSync(
    new URL('../src/components/exam-profiles/ExamProfilesStudio.tsx', import.meta.url),
    'utf8',
  )
  const types = readFileSync(
    new URL('../../../packages/core/src/exam-profiles/types.ts', import.meta.url),
    'utf8',
  )

  it('renders the Arabic note when the locale is Arabic, the English one otherwise', () => {
    expect(studio).toContain('arabicUi ? preset.sourceNoteAr : preset.sourceNote')
  })

  it('does not fall back to the English note in an Arabic UI', () => {
    expect(studio).not.toContain("arabicUi ? preset.sourceNote : preset.sourceNote")
    expect(studio).not.toContain('preset.sourceNote ||')
  })

  it('declares sourceNoteAr as a required field, not an optional one', () => {
    expect(types).toContain('sourceNoteAr: string')
    expect(types).not.toContain('sourceNoteAr?:')
  })
})
