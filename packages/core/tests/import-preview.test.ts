/**
 * The dry run's sample cards (spec 17.70, IRS-003 rule 1).
 *
 * The cases: the sample follows the file's order, it stops at five, it reads each type's own prompt
 * field, it cuts long text at 80 characters, and it never composes text a card does not have.
 */
import { describe, it, expect } from 'vitest'
import { PREVIEW_FRONT_CHARS, PREVIEW_SAMPLE_COUNT, previewSamples } from '../src/import/preview'

describe('previewSamples', () => {
  it('reads the prompt field of each card type', () => {
    const samples = previewSamples([
      { type: 'basic', content: { basic: { front: 'capital of France', back: 'Paris' } } },
      { type: 'cloze', content: { cloze: { text: 'The {{c1::mitochondria}} is the powerhouse' } } },
      { type: 'mcq', content: { mcq: { question: 'Which is prime?', options: [] } } },
      { type: 'typein', content: { typein: { question: 'Name the enzyme' } } },
      { type: 'grammar', content: { grammar: { sentence: 'She ___ to school' } } },
    ])
    expect(samples.map((s) => s.front)).toEqual([
      'capital of France',
      'The {{c1::mitochondria}} is the powerhouse',
      'Which is prime?',
      'Name the enzyme',
      'She ___ to school',
    ])
    expect(samples.map((s) => s.type)).toEqual(['basic', 'cloze', 'mcq', 'typein', 'grammar'])
  })

  it('stops at five cards', () => {
    const cards = Array.from({ length: 12 }, (_, i) => ({
      type: 'basic',
      content: { basic: { front: `card ${i}`, back: 'a' } },
    }))
    expect(previewSamples(cards)).toHaveLength(PREVIEW_SAMPLE_COUNT)
    expect(previewSamples(cards)[4]!.front).toBe('card 4')
  })

  it('collapses whitespace and cuts long text with an ellipsis', () => {
    const long = 'word '.repeat(40)
    const [sample] = previewSamples([{ type: 'basic', content: { basic: { front: long } } }])
    expect(sample!.front.length).toBe(PREVIEW_FRONT_CHARS)
    expect(sample!.front.endsWith('…')).toBe(true)
    expect(sample!.front).not.toContain('  ')
  })

  it('gives an empty front rather than inventing one for a card with no text', () => {
    const [sample] = previewSamples([{ type: 'occlusion', content: { occlusion: { imageId: 3 } } }])
    expect(sample).toEqual({ type: 'occlusion', front: '' })
  })

  it('survives a card whose content is not an object', () => {
    expect(previewSamples([{ type: 'basic', content: null }])).toEqual([
      { type: 'basic', front: '' },
    ])
  })
})
