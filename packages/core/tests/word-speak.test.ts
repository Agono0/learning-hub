import { describe, expect, it } from 'vitest'
import { planSpeak, speechRate } from '../src/reading/word-speak'

const voices = [{ lang: 'ar-EG' }, { lang: 'en-US' }]

describe('speak a word (LKP-003)', () => {
  it('uses a voice for the language of the text', () => {
    const plan = planSpeak('كتاب', { voices, rate: 1 })
    expect(plan.kind === 'speak' && plan.lang).toBe('ar')
    expect(plan.kind === 'speak' && plan.shortcut).toBe('Alt+P')
  })

  it('takes the rate from the speech setting, inside the range a voice can honor', () => {
    expect(speechRate(1.4)).toBe(1.4)
    expect(speechRate(9)).toBe(2)
    expect(speechRate(0.1)).toBe(0.5)
    expect(speechRate(Number.NaN)).toBe(1)
  })

  it('reports a missing voice instead of failing silently', () => {
    expect(planSpeak('こんにちは', { voices, rate: 1 })).toEqual({
      kind: 'unavailable',
      lang: 'und',
      key: 'l6z.speak.noVoice',
    })
  })

  it('keeps no audio in the plan', () => {
    const plan = planSpeak('book', { voices, rate: 1 })
    expect(Object.keys(plan).sort()).toEqual(['kind', 'lang', 'rate', 'shortcut', 'text'])
  })
})
