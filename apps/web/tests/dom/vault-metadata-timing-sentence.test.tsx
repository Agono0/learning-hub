/**
 * The metadata note's timing sentence, in the words a reader sees (ENC-160, spec 27.17).
 *
 * The sentence carries three durations: the batch interval, the idle flush and the jitter. A number
 * written in front of a bare unit word is only correct for the value it was written for. The Arabic
 * catalog used to put the dual noun "ثانيتين" after the interpolated number, so the page printed
 * "2 ثانيتين" for the shipped two-second flush and would have printed "3 ثانيتين" the moment a
 * constant changed - and no test noticed, because the API test asserts the number and the core test
 * asserts a key name.
 *
 * Both catalogs now select the plural form from the value, and this asserts the sentence itself at
 * the shipped constants and at values that land in other Arabic plural categories (few for 3, many
 * for 11). The catalog and the call site are checked together: a call site that hands the sentence a
 * pre-formatted string cannot select a plural category, so the render is the guard.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, waitFor } from '@testing-library/react'
import { registerLaneCatalogs } from '@learning-hub/core/i18n'
import { registerCatalog } from '@learning-hub/core/i18n/catalogs/registry'
import { ar as arCore } from '@learning-hub/core/i18n/catalogs/ar'
import { en as enLane } from '../../../../packages/core/src/i18n/catalogs/lanes/l5-security-vault'
import { ar as arLane } from '../../../../packages/core/src/i18n/catalogs/lanes/l5-security-vault.ar'

const policy = vi.hoisted(() => ({
  body: {
    learnable: [],
    notLearnable: [],
    paragraphKey: 'metadata.paragraph',
    buckets: [256, 1048576],
    maxItemBytes: 1048576,
    timing: {
      batchIntervalMs: 5000,
      idleFlushMs: 2000,
      maxJitterMs: 2000,
      remainingKey: 'metadata.timing.remaining',
      noCoverKey: 'metadata.timing.noCover',
    },
  },
}))

vi.mock('../../src/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../src/lib/transport')>()
  return { ...actual, apiGet: async () => policy.body }
})

import { VaultMetadataNote } from '../../src/components/VaultMetadataNote'

// The suite registers the core English and Arabic catalogs; the lane carrying these words is merged
// the way the app merges it (English in place, Arabic over the core map).
registerLaneCatalogs({ 'l5-security-vault': enLane })
registerCatalog('ar', { ...arCore, ...arLane })

/** The translator isolates the values it interpolates; the marks are invisible, not content. */
const visible = (text: string | null | undefined): string =>
  (text ?? '').replace(/[\u2066-\u2069\u200e\u200f]/g, '')

beforeEach(() => {
  policy.body.timing.batchIntervalMs = 5000
  policy.body.timing.idleFlushMs = 2000
  policy.body.timing.maxJitterMs = 2000
})

afterEach(() => {
  cleanup()
})

describe('the metadata note timing sentence', () => {
  it('names the unit once in English, from the number', async () => {
    const { container } = render(<VaultMetadataNote locale="en" />)
    await waitFor(() => expect(container.textContent).toContain('Writes are batched'))
    expect(visible(container.textContent)).toContain(
      'Writes are batched at most every 5 seconds, sent when the person pauses for 2 seconds, with up to 2 seconds of random jitter.',
    )
  })

  it('uses the Arabic dual for two seconds, with no number in front of it', async () => {
    const { container } = render(<VaultMetadataNote locale="ar" />)
    await waitFor(() => expect(container.textContent).toContain('تُجمع الكتابات'))
    const sentence = visible(container.textContent)
    expect(sentence).toContain(
      'تُجمع الكتابات كل 5 ثوانٍ على الأكثر، وتُرسل عند توقف الشخص ثانيتين، مع حتى ثانيتين من التأخير العشوائي.',
    )
    // The defect this guards: a number followed by the dual noun.
    expect(sentence).not.toMatch(/\d+\s*ثانيتين/)
  })

  it('follows the number into the other Arabic plural categories when a constant changes', async () => {
    policy.body.timing.idleFlushMs = 3000
    policy.body.timing.maxJitterMs = 11000
    const { container } = render(<VaultMetadataNote locale="ar" />)
    await waitFor(() => expect(container.textContent).toContain('تُجمع الكتابات'))
    const sentence = visible(container.textContent)
    // few: 3 ثوانٍ. many: 11 ثانية.
    expect(sentence).toContain('عند توقف الشخص 3 ثوانٍ')
    expect(sentence).toContain('حتى 11 ثانية من التأخير العشوائي')
    expect(sentence).not.toContain('ثانيتين')
  })
})
