/**
 * The metadata note substitutes five numbers into two sentences. It used to do that with
 * `.replace('{first}', String(...))` on an already-resolved string, which is the one thing the
 * translator's params path exists to avoid: a raw substitution is not formatted for the locale and,
 * in Arabic, is not bidi-isolated, so a number can be moved across the words around it.
 *
 * These tests read the rendered sentences rather than the source. In Arabic every substituted value
 * must arrive inside its own isolate; in English the sentence must read as it did, with no isolates
 * and the same numbers. Reverting to `.replace` fails the first one outright.
 */
import React from 'react'
import { cleanup, render, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { CATALOGS } from '@learning-hub/core/i18n'
import { en as vaultEn } from '@learning-hub/core/i18n/catalogs/lanes/l5-security-vault'
import { ar as vaultAr } from '@learning-hub/core/i18n/catalogs/lanes/l5-security-vault.ar'
import { ar as designerAr } from '@learning-hub/core/i18n/catalogs/lanes/l3-designer-settings.ar'

const apiGet = vi.fn()

vi.mock('../../src/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../src/lib/transport')>()
  return { ...actual, apiGet: (...args: unknown[]) => apiGet(...args) }
})

import { VaultMetadataNote } from '../../src/components/VaultMetadataNote'

Object.assign(CATALOGS.en, vaultEn)
Object.assign(CATALOGS.ar, vaultAr)

/** The Arabic word for a byte, which is what the size sentence ends in. */
const BYTES_AR = designerAr['diagnostics.common.bytes.bytes']

const BODY = {
  learnable: [],
  notLearnable: [],
  paragraphKey: 'metadata.subtitle',
  buckets: [900, 4096],
  maxItemBytes: 65536,
  timing: {
    batchIntervalMs: 5000,
    idleFlushMs: 2000,
    maxJitterMs: 3000,
    remainingKey: 'metadata.timing.remainingTitle',
    noCoverKey: 'metadata.timing.noCoverTitle',
  },
}

/** Each substituted value, in its own isolate, whatever digits the locale uses. */
const isolatedNumbers = (text: string) =>
  text.match(/\u2068[\d\u0660-\u0669][\d\u0660-\u0669,.\u066b\u066c]*\u2069/g) ?? []

async function renderNote(locale: string, marker: string) {
  apiGet.mockResolvedValueOnce(BODY)
  const view = render(<VaultMetadataNote locale={locale} />)
  await waitFor(() => expect(view.container.textContent).toContain(marker))
  return view.container.textContent ?? ''
}

beforeEach(() => {
  window.localStorage.clear()
  apiGet.mockReset()
})

afterEach(cleanup)

describe('the metadata note in Arabic', () => {
  it('puts each number the note prints inside its own isolate', async () => {
    const text = await renderNote('ar', BYTES_AR)
    // Four, not five: two in the size sentence, and in the timing sentence the batch interval and
    // the jitter. The idle flush is 2 seconds, and the Arabic dual prints «ثانيتين» with no digit
    // in front of it, so that value arrives as a word rather than a number. `.replace` isolates
    // none of them.
    expect(isolatedNumbers(text)).toHaveLength(4)
  })

  it('leaves no placeholder behind', async () => {
    const text = await renderNote('ar', BYTES_AR)
    expect(text).not.toMatch(/\{\w+\}/)
  })
})

describe('the metadata note in English', () => {
  it('reads as it did, with the numbers filled in and no isolates', async () => {
    const text = await renderNote('en', 'buckets')
    expect(text).toContain('900')
    expect(text).toMatch(/65[,]?536/)
    expect(text).not.toContain('\u2068')
    expect(text).not.toMatch(/\{\w+\}/)
  })
})
