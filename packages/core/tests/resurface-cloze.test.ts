import { describe, expect, it } from 'vitest'
import {
  CLOZE_EXCERPT_MAX,
  clozeAvailable,
  countText,
  excerptCut,
  verifyClozeAnswers,
} from '../src/resurface/cloze'

const excerpt =
  'Mitochondria produce ATP through oxidative phosphorylation. The process happens in the inner membrane.'

describe('cloze cards from a reading excerpt (18.68 HLX-004)', () => {
  it('answer_not_in_text_dropped', () => {
    const check = verifyClozeAnswers(excerpt, [
      { text: 'Mitochondria produce ___ through oxidative phosphorylation.', answers: ['ATP'] },
      { text: 'The process happens in the ___ membrane.', answers: ['outer'] },
    ])
    expect(check.kept).toHaveLength(1)
    expect(check.dropped).toBe(1)
  })

  it('a card with no answer at all is dropped rather than kept', () => {
    const check = verifyClozeAnswers(excerpt, [
      { text: 'Mitochondria produce ___', answers: ['  '] },
    ])
    expect(check).toEqual({ kept: [], dropped: 1 })
  })

  it('the answer check is case sensitive, as the spec says', () => {
    const check = verifyClozeAnswers(excerpt, [{ text: 'ATP comes from ___', answers: ['atp'] }])
    expect(check.dropped).toBe(1)
  })

  it('an Arabic answer with tashkeel is not dropped over the vowel marks', () => {
    const arabic = 'الطاقة تُنتج في الميتوكوندريا داخل الخلية.'
    const check = verifyClozeAnswers(arabic, [
      { text: 'الطاقة تنتج في ___ داخل الخلية.', answers: ['الميتوكوندريا'] },
    ])
    expect(check.kept).toHaveLength(1)
    expect(check.dropped).toBe(0)
  })

  it('excerpt_cut_at_12000', () => {
    const long = 'x'.repeat(15_000)
    expect(excerptCut(long)).toHaveLength(CLOZE_EXCERPT_MAX)
    expect(CLOZE_EXCERPT_MAX).toBe(12_000)
    // An answer past the cut was never sent, so it cannot be checked as present.
    const check = verifyClozeAnswers(`${long} tail answer`, [
      { text: 'a ___', answers: ['tail answer'] },
    ])
    expect(check.dropped).toBe(1)
  })

  it('counts_n_and_m_shown', () => {
    const check = verifyClozeAnswers(excerpt, [
      { text: 'a ___', answers: ['ATP'] },
      { text: 'b ___', answers: ['invented'] },
      { text: 'c ___', answers: ['inner membrane'] },
    ])
    expect(countText(check)).toEqual({
      key: 'l7d.resurface.clozeCount',
      params: { n: '2', m: '1' },
    })
  })

  it('hidden_without_provider', () => {
    expect(clozeAvailable(null)).toBe(false)
    expect(clozeAvailable('  ')).toBe(false)
    expect(clozeAvailable('anthropic')).toBe(true)
  })
})
