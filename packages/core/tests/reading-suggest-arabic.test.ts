import { describe, expect, it } from 'vitest'
import { extractHighlightCandidates, splitSentences } from '../src/reading'

describe('suggested sentences across scripts (18.68 HLX-003)', () => {
  it('splits an Arabic paragraph, which has no capitals to look for', () => {
    const arabic =
      'تُعرَّف الطاقة بأنها القدرة على القيام بعمل ما في الفيزياء. لذلك فإن فهم الطاقة مهم جدا في كل دراسة. ' +
      'وتُقاس الطاقة بوحدات تسمى الجول في النظام الدولي للوحدات.'
    const sentences = splitSentences(arabic)
    expect(sentences).toHaveLength(3)
    expect(sentences[1]).toMatch(/^لذلك/)
  })

  it('a long Arabic paragraph is no longer one over long item that gets dropped', () => {
    // Before the split rule an Arabic paragraph arrived as one item over 400
    // characters and the length window threw it away, so the helper suggested
    // nothing at all for Arabic.
    const arabic =
      'تُعرَّف الطاقة بأنها القدرة على القيام بعمل ما في الفيزياء. لأن الطاقة تتحول من شكل إلى آخر دائما في ' +
      'كل تجربة نقوم بها في المختبر. وتُقاس الطاقة بوحدات تسمى الجول في النظام الدولي للوحدات.'
    const sentences = splitSentences(arabic)
    expect(sentences.length).toBeGreaterThan(1)
    expect(sentences.every((sentence) => sentence.length <= 400)).toBe(true)
  })

  it('an Arabic sentence with a number can be suggested, because a number is a cue in any script', () => {
    // The cue phrase list is English. The spec leaves an Arabic list to a native
    // speaker, so what reaches an Arabic reader today is the numeric path: a
    // digit or a percent sign, plus the early position bonus.
    const arabic =
      'تُعرَّف الطاقة بأنها القدرة على القيام بعمل ما. لأن 40 بالمئة من التجارب تقيس الطاقة نفسها. ' +
      'وتُقاس الطاقة بوحدات تسمى الجول.'
    const candidates = extractHighlightCandidates(arabic)
    expect(candidates).toHaveLength(1)
    expect(candidates[0]).toContain('40')
  })

  it('still splits an English paragraph the way it always did', () => {
    const english =
      'Energy is defined as the capacity to do work. Because it changes form, we measure it.'
    expect(splitSentences(english)).toHaveLength(2)
  })

  it('a terminator followed by a lower case word does not split', () => {
    expect(splitSentences('see figure 3.4 for the chart of energy use over time')).toHaveLength(1)
  })

  it('len_29_dropped_31_kept', () => {
    // The window is 30 to 400 characters: a sentence just under 30 is never
    // suggested and one just over it can be.
    const under = 'Because it is short ok here.'
    const over = 'Because it is long enough to suggest.'
    expect(under.length).toBeLessThan(30)
    expect(over.length).toBeGreaterThanOrEqual(30)
    expect(extractHighlightCandidates(`${under} ${over}`)).toEqual([over])
  })

  it('at most ten, in text order', () => {
    const sentence = (n: number) => `Because sentence number ${n} is here and it is long enough.`
    const text = Array.from({ length: 20 }, (_, i) => sentence(i + 1)).join(' ')
    const out = extractHighlightCandidates(text)
    expect(out).toHaveLength(10)
    const indexes = out.map((s) => Number(/number (\d+)/.exec(s)?.[1] ?? 0))
    expect([...indexes].sort((a, b) => a - b)).toEqual(indexes)
  })

  it('ten thousand words stay well inside the time budget', () => {
    const sentence =
      'Because the energy of a system is defined as its capacity to do work, it matters. '
    const text = sentence.repeat(900)
    const started = performance.now()
    extractHighlightCandidates(text)
    expect(performance.now() - started).toBeLessThan(200)
  })
})
