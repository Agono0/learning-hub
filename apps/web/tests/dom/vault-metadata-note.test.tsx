/**
 * The vault metadata note, in the reader's language and on the light theme.
 *
 * Three defects this pins down, all of them on `/settings/vault-metadata`: the note was written in
 * `text-white`, which leaves it unreadable on the light theme; its numbers were pasted into the
 * resolved sentence with `.replace()`, so they stayed Latin digits whatever numerals the reader
 * chose and were never isolated for bidi; and the component defaulted its `locale` prop to `'en'`,
 * so an Arabic reader got the whole note in English.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, waitFor } from '@testing-library/react'
import { ensureCatalog } from '@learning-hub/core/i18n/index'
import { VaultMetadataNote } from '../../src/components/VaultMetadataNote'

const FSI = '\u2068'
const PDI = '\u2069'

const policy = vi.hoisted(() => ({
  learnable: [{ field: 'sizeBuckets', key: 'metadata.learn.sizes' }],
  notLearnable: [{ field: 'title', key: 'metadata.cannot.titles' }],
  paragraphKey: 'metadata.paragraph',
  buckets: [1024, 4096],
  maxItemBytes: 1048576,
  timing: {
    batchIntervalMs: 5000,
    idleFlushMs: 2000,
    maxJitterMs: 1000,
    remainingKey: 'metadata.timing.remaining',
    noCoverKey: 'metadata.timing.noCover',
  },
}))

vi.mock('@/lib/transport', () => ({ apiGet: async () => policy }))

function setLanguage(locale: string, numerals: string) {
  window.localStorage.setItem('language.locale', JSON.stringify(locale))
  window.localStorage.setItem('language.numerals', JSON.stringify(numerals))
}

beforeEach(async () => {
  cleanup()
  await ensureCatalog('ar')
})

afterEach(() => {
  cleanup()
  window.localStorage.removeItem('language.locale')
  window.localStorage.removeItem('language.numerals')
})

describe('the vault metadata note in Arabic', () => {
  it('writes the size and timing numbers in the reader digits, isolated, not pasted in', async () => {
    setLanguage('ar', 'arab')
    const { container } = render(<VaultMetadataNote />)

    // A number the translator formats is one isolated run of Arabic-Indic digits.
    await waitFor(() =>
      expect(container.textContent).toMatch(
        new RegExp(`${FSI}[\\u0660-\\u0669][\\u0660-\\u0669\\u066C]*${PDI}`),
      ),
    )
    const text = container.textContent ?? ''
    // The three values the sentence carries, and none of them left as a Latin number or a
    // placeholder: `.replace('{first}', String(...))` produced exactly those.
    expect(text).not.toContain('1024')
    expect(text).not.toContain('4096')
    expect(text).not.toContain('1048576')
    expect(text).not.toContain('{first}')
    expect(text).not.toContain('{last}')
    expect(text).not.toContain('{batch}')
    // The words are the Arabic lane, not keys.
    expect(text).not.toContain('metadata.sizes.line')
    expect(text).not.toContain('metadata.timing.line')
  })
})

describe('the vault metadata note in English', () => {
  it('carries the values through the translator and holds no white-on-white text', async () => {
    setLanguage('en', 'auto')
    const { container } = render(<VaultMetadataNote />)

    await waitFor(() => expect(container.textContent).toContain('buckets'))
    const text = container.textContent ?? ''
    expect(text).not.toContain('{first}')
    expect(text).not.toContain('{batch}')
    // The note used `text-white` throughout, which is invisible on the light theme.
    expect(container.innerHTML).not.toContain('text-white')
  })
})
