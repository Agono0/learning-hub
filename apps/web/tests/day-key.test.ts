import { describe, expect, it } from 'vitest'
import { formatDayKey } from '../src/lib/day-key'

describe('the Today header date', () => {
  it('prints the day the key names, not the key', () => {
    const en = formatDayKey('2026-12-05', 'en')
    expect(en).not.toContain('2026-12-05')
    expect(en).toContain('Saturday')
    expect(en).toContain('December')
    expect(en).toContain('5')
  })

  it('formats in Arabic for an Arabic reader', () => {
    const ar = formatDayKey('2026-12-05', 'ar')
    expect(ar).not.toBe('2026-12-05')
    expect(ar).not.toContain('-')
  })

  it('leaves a key it cannot read alone', () => {
    expect(formatDayKey('not-a-key', 'en')).toBe('not-a-key')
    expect(formatDayKey('', 'ar')).toBe('')
  })
})
