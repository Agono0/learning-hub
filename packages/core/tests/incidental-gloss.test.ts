/**
 * @file packages/core/tests/incidental-gloss.test.ts
 * @description Acceptance checks for MTC-701: the reader's gloss vocabulary is
 * single words only, a two-character front glosses nothing, the card cut is
 * reported, and Arabic punctuation splits a word from its sentence mark.
 */

import { describe, expect, it } from 'vitest'
import {
  buildIncidentalGlossMap,
  extractIncidentalGlossTokens,
  INCIDENTAL_GLOSS_CARD_LIMIT,
} from '../src/circadian'

const card = (id: number, front: string, back: string | null) => ({ id, front, back })

describe('incidental gloss vocabulary', () => {
  it('lists a single-word match once', () => {
    const { map } = buildIncidentalGlossMap([card(1, 'ephemeral', 'short-lived')])
    const tokens = extractIncidentalGlossTokens('An ephemeral joy.', map)
    const glossed = tokens.filter((t) => !t.isKnown)
    expect(glossed).toHaveLength(1)
    expect(glossed[0]!.normalized).toBe('ephemeral')
    expect(glossed[0]!.definition).toBe('short-lived')
  })

  it('never adds a phrase front, even when the text contains the phrase', () => {
    const { map } = buildIncidentalGlossMap([card(2, 'carry on', 'continue')])
    expect(map.size).toBe(0)
    const tokens = extractIncidentalGlossTokens('Please carry on reading.', map)
    expect(tokens.some((t) => !t.isKnown)).toBe(false)
  })

  it('never adds a two-character front', () => {
    const { map } = buildIncidentalGlossMap([card(3, 'ab', 'away')])
    expect(map.size).toBe(0)
  })

  it('skips a card with an empty back', () => {
    const { map } = buildIncidentalGlossMap([card(4, 'mitochondria', '   ')])
    expect(map.size).toBe(0)
  })

  it('matches Arabic punctuation as a separator', () => {
    const { map } = buildIncidentalGlossMap([card(5, 'كتاب', 'book')])
    const tokens = extractIncidentalGlossTokens('قرأت كتاب، ثم نمت', map)
    const glossed = tokens.filter((t) => !t.isKnown)
    expect(glossed).toHaveLength(1)
    expect(glossed[0]!.word).toBe('كتاب')
  })

  it('folds Arabic diacritics, so a vocalised word matches a plain front', () => {
    const { map } = buildIncidentalGlossMap([card(6, 'كتاب', 'book')])
    const tokens = extractIncidentalGlossTokens('كِتاب', map)
    const glossed = tokens.filter((t) => !t.isKnown)
    expect(glossed).toHaveLength(1)
    expect(glossed[0]!.cardId).toBe(6)
  })

  it('folds alef variants and teh marbuta in the card front', () => {
    const { map } = buildIncidentalGlossMap([card(9, 'أمل', 'hope'), card(10, 'مدرسة', 'school')])
    expect(map.has('امل')).toBe(true)
    expect(map.has('مدرسه')).toBe(true)
  })

  it('folds Latin accents, so resume matches résumé', () => {
    const { map } = buildIncidentalGlossMap([card(11, 'résumé', 'CV')])
    const tokens = extractIncidentalGlossTokens('Send a resume today.', map)
    const glossed = tokens.filter((t) => !t.isKnown)
    expect(glossed).toHaveLength(1)
    expect(glossed[0]!.word).toBe('resume')
  })

  it('normalizes the card front too, so a vocalised front still matches', () => {
    const { map } = buildIncidentalGlossMap([card(12, 'كِتاب', 'book')])
    const direct = extractIncidentalGlossTokens('كتاب', map)
    expect(direct.filter((t) => !t.isKnown)).toHaveLength(1)
  })

  it('reports the card cut instead of hiding it', () => {
    const cards = Array.from({ length: INCIDENTAL_GLOSS_CARD_LIMIT + 1 }, (_, i) =>
      card(i + 1, `word${i}`, `gloss ${i}`),
    )
    const vocab = buildIncidentalGlossMap(cards)
    expect(vocab.consideredCards).toBe(INCIDENTAL_GLOSS_CARD_LIMIT)
    expect(vocab.truncated).toBe(true)
    expect(vocab.map.has(`word${INCIDENTAL_GLOSS_CARD_LIMIT}`)).toBe(false)
  })

  it('keeps the first card when two cards share a front', () => {
    const { map } = buildIncidentalGlossMap([
      card(7, 'Photosynthesis', 'first gloss'),
      card(8, 'photosynthesis', 'second gloss'),
    ])
    expect(map.get('photosynthesis')!.cardId).toBe(7)
  })
})
