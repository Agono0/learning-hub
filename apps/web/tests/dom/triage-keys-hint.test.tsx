/**
 * The inbox keyboard hint is a catalog message, not a hard-coded English line: in Arabic it reads as
 * Arabic with the key letters isolated, and the position line reads "n من m".
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render } from '@testing-library/react'

let locale = 'en'
vi.mock('../../src/lib/settings-store', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../src/lib/settings-store')>()
  return {
    ...actual,
    useStoredSetting: (id: string) => (id === 'language.locale' ? locale : undefined),
  }
})

import { TriageKeys } from '../../src/components/capture/inbox/TriageKeys'

const rows = [
  { id: 'a', createdAt: 2 },
  { id: 'b', createdAt: 1 },
]

describe('TriageKeys hint', () => {
  afterEach(() => cleanup())

  it('reads in English in English', () => {
    locale = 'en'
    const { container } = render(<TriageKeys rows={rows} onFocus={() => {}} onDiscard={() => {}} />)
    expect(container.textContent).toContain('Delete discards with undo')
    expect(container.textContent).toContain('1 of 2.')
  })

  it('reads in Arabic in Arabic, with no English sentence left', () => {
    locale = 'ar'
    const { container } = render(<TriageKeys rows={rows} onFocus={() => {}} onDiscard={() => {}} />)
    const text = container.textContent ?? ''
    expect(text).not.toContain('discards with undo')
    expect(text).toMatch(/[\u0600-\u06FF]/)
    expect(text).toContain('\u2068J\u2069')
    expect(text).toContain('من')
  })
})
