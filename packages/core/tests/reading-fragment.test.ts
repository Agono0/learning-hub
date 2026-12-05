import { describe, expect, it } from 'vitest'
import {
  WORDS_PER_DAY_DEFAULT,
  fragmentAnchor,
  nextFragment,
  positionFromAnchor,
} from '../src/reading'

describe('daily reading fragment observed behaviour (18.77 HLQ-003)', () => {
  it('size_below_50_uses_default', () => {
    // The old two-word fragment is gone by rule 6: a size under 50 is replaced
    // by the default, so a five word source is read in one go.
    const fragment = nextFragment({ content: 'a b c d e', position: 0 }, 2)
    expect(fragment.text).toBe('a b c d e')
    expect(fragment.done).toBe(true)
    expect(fragment.nextPosition).toBe(100)
    expect(fragment.messageKey).toBe('l7f.reading.finished')
  })

  it('size_out_of_range_uses_default', () => {
    const words = Array.from({ length: 2000 }, (_, i) => `w${i}`)
    const source = { content: words.join(' '), position: 0 }
    expect(nextFragment(source, 49).words).toBe(WORDS_PER_DAY_DEFAULT)
    expect(nextFragment(source, 5_001).words).toBe(WORDS_PER_DAY_DEFAULT)
    expect(nextFragment(source, 5_000).words).toBe(2_000)
  })

  it('size_nan_uses_default', () => {
    const words = Array.from({ length: 2000 }, (_, i) => `w${i}`)
    const fragment = nextFragment({ content: words.join(' '), position: 0 }, Number.NaN)
    expect(fragment.words).toBe(WORDS_PER_DAY_DEFAULT)
    expect(Number.isFinite(fragment.nextPosition)).toBe(true)
    expect(fragment.text).not.toBe('')
  })

  it('a fifty word fragment at position 0 stores 50', () => {
    const words = Array.from({ length: 100 }, (_, i) => `w${i}`)
    const fragment = nextFragment({ content: words.join(' '), position: 0 }, 50)
    expect(fragment.words).toBe(50)
    expect(fragment.nextPosition).toBe(50)
    expect(fragment.done).toBe(false)
    expect(fragment.messageKey).toBeNull()
  })

  it('finished_state_message', () => {
    const fragment = nextFragment({ content: 'one two three four five', position: 100 })
    expect(fragment.done).toBe(true)
    expect(fragment.text).toBe('')
    expect(fragment.messageKey).toBe('l7f.reading.finished')
  })

  it('empty_source_done_at_once', () => {
    const fragment = nextFragment({ content: '   ' })
    expect(fragment.done).toBe(true)
    expect(fragment.messageKey).toBe('l7f.reading.empty')
  })

  it('anchor_restores_place_after_edit', () => {
    const words = Array.from({ length: 1000 }, (_, i) => `word${i}`)
    const source = { content: words.join(' '), position: 50 }
    const fragment = nextFragment(source, 100)
    const anchor = fragmentAnchor(fragment)
    // An edit at the start moves every word down by 100.
    const inserted = [...Array.from({ length: 100 }, (_, i) => `new${i}`), ...words]
    const edited = { content: inserted.join(' '), position: 50 }
    // The stored percent now points 100 words early.
    expect(nextFragment(edited, 100).text.startsWith('word400')).toBe(false)
    const restored = positionFromAnchor(edited, anchor)
    const next = nextFragment({ ...edited, position: restored }, 100)
    expect(next.text.startsWith('word500')).toBe(true)
  })
})
