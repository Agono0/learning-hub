import { describe, expect, it } from 'vitest'
import {
  PREVIEW_SAMPLE_COUNT,
  SAMPLE_TEXT_MAX,
  cutText,
  pickSamples,
  sampleText,
} from '../src/capture/import-preview'

describe('cutText', () => {
  it('collapses whitespace and leaves short text alone', () => {
    expect(cutText('  a \n  b  ')).toBe('a b')
  })

  it('cuts to 80 characters including the ellipsis', () => {
    const cut = cutText('x'.repeat(200))
    expect(Array.from(cut)).toHaveLength(SAMPLE_TEXT_MAX)
    expect(cut.endsWith('…')).toBe(true)
  })

  it('keeps text of exactly 80 characters whole', () => {
    expect(cutText('y'.repeat(80))).toBe('y'.repeat(80))
  })

  it('counts Arabic letters and emoji as characters, not code units', () => {
    const cut = cutText('س'.repeat(100))
    expect(Array.from(cut)).toHaveLength(SAMPLE_TEXT_MAX)
    expect(cutText('😀'.repeat(81))).toBe(`${'😀'.repeat(79)}…`)
  })
})

describe('sampleText', () => {
  it('reads the front of each text format', () => {
    expect(sampleText({ type: 'basic', content: { basic: { front: 'Q', back: 'A' } } })).toBe('Q')
    expect(sampleText({ type: 'cloze', content: { cloze: { text: 'The {{c1::cell}}' } } })).toBe(
      'The {{c1::cell}}',
    )
    expect(sampleText({ type: 'mcq', content: { mcq: { question: 'Which?' } } })).toBe('Which?')
    expect(sampleText({ type: 'typein', content: { typein: { question: 'Name it' } } })).toBe(
      'Name it',
    )
  })

  it('falls back to the format name when there is no text front', () => {
    expect(sampleText({ type: 'occlusion', content: { occlusion: { imageId: 1 } } })).toBe(
      'occlusion',
    )
    expect(sampleText({ type: 'basic', content: { basic: { front: '   ' } } })).toBe('basic')
  })
})

describe('pickSamples', () => {
  it('takes the first five in file order', () => {
    const cards = Array.from({ length: 9 }, (_, i) => ({
      type: 'basic',
      content: { basic: { front: `Q${i}`, back: 'A' } },
    }))
    const samples = pickSamples(cards)
    expect(samples).toHaveLength(PREVIEW_SAMPLE_COUNT)
    expect(samples.map((s) => s.text)).toEqual(['Q0', 'Q1', 'Q2', 'Q3', 'Q4'])
  })

  it('returns fewer when the file has fewer', () => {
    expect(pickSamples([])).toEqual([])
  })
})
