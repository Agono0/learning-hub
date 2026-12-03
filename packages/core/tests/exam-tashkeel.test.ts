import { describe, expect, it } from 'vitest'
import {
  carriesTashkeel,
  tashkeelOptions,
  tashkeelView,
  withoutTashkeel,
} from '../src/exam-sim/tashkeel'

const vowelled = 'كِتَابٌ جَدِيدٌ'
const plain = 'كتاب جديد'

describe('tashkeel display (ARE-066)', () => {
  it('detects marks, including the superscript alef', () => {
    expect(carriesTashkeel(vowelled)).toBe(true)
    expect(carriesTashkeel(plain)).toBe(false)
    expect(carriesTashkeel('هٰذا')).toBe(true)
  })

  it('strips marks for display and leaves the letters alone', () => {
    expect(withoutTashkeel(vowelled)).toBe(plain)
    expect(withoutTashkeel('أَحْمَد')).toBe('أحمد')
    expect(withoutTashkeel('كــتاب')).toBe('كتاب')
  })

  it('shows the author text byte for byte in original and full', () => {
    expect(tashkeelView(vowelled, 'original').text).toBe(vowelled)
    expect(tashkeelView(vowelled, 'full').text).toBe(vowelled)
  })

  it('never changes the stored text: every mode returns a display value only', () => {
    const stored = vowelled
    tashkeelView(stored, 'none')
    tashkeelView(stored, 'full')
    tashkeelView(stored, 'original')
    expect(stored).toBe(vowelled)
    expect(tashkeelView(stored, 'none').text).not.toBe(stored)
  })

  it('disables full with a reason when the passage carries no marks', () => {
    const options = tashkeelOptions(plain)
    const full = options.find((option) => option.mode === 'full')
    expect(full?.available).toBe(false)
    expect(full?.reason).toBe('no-diacritics')
    expect(options.find((option) => option.mode === 'none')?.available).toBe(true)
  })

  it('falls back to original instead of auto-vowelling', () => {
    const view = tashkeelView(plain, 'full')
    expect(view.mode).toBe('original')
    expect(view.text).toBe(plain)
    expect(view.fallbackReason).toBe('no-diacritics')
  })

  it('offers all three modes when the passage is vowelled', () => {
    expect(tashkeelOptions(vowelled).every((option) => option.available)).toBe(true)
  })
})
