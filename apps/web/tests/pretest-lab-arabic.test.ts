/**
 * The pretest lab's two accessible names in Arabic (#3172).
 *
 * Both fields are announced through the catalog, so an Arabic reader hears an Arabic sentence rather
 * than a raw key or an English one. The guess field renders first; the retest field appears once the
 * session reaches that phase, which a candidate whose pretest is already solid does immediately.
 */
import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { ar } from '../../../packages/core/src/i18n/catalogs/lanes/l7-review-flow.ar'
import { en } from '../../../packages/core/src/i18n/catalogs/lanes/l7-review-flow'
import { PretestingLab, type PretestCandidate } from '../src/components/PretestingLab'

vi.mock('../src/lib/settings-store', async (original) => ({
  ...(await original<typeof import('../src/lib/settings-store')>()),
  useStoredSetting: (key: string) => (key === 'language.locale' ? 'ar' : undefined),
}))

const candidate = (over: Partial<PretestCandidate> = {}): PretestCandidate => ({
  cardId: 7,
  front: 'Mitochondria',
  target: 'ATP production',
  kind: 'basic',
  question: 'What is the role of mitochondria?',
  relatedness: 0.8,
  solidPretest: false,
  stability: 1.2,
  difficulty: 4.5,
  ...over,
})

const GUESS = 'l7.pretest.guess.aria'
const RETEST = 'l7.pretest.retest.aria'

describe('the pretest lab in Arabic', () => {
  it('announces the guess field with the catalog sentence, not the key and not the English one', () => {
    const html = renderToString(React.createElement(PretestingLab, { candidates: [candidate()] }))
    expect(html).toContain(ar[GUESS])
    expect(html).not.toContain(GUESS)
    expect(html).not.toContain(en[GUESS])
  })

  it('carries a different Arabic sentence for the retest field than the English one', () => {
    expect(ar[RETEST]).not.toBe(en[RETEST])
    expect(ar[RETEST]).not.toContain('{')
  })
})
