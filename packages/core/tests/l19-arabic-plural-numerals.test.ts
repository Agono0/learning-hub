import { describe, expect, it } from 'vitest'
import { ar as weaknessHistoryAr } from '../src/i18n/catalogs/lanes/a11-weakness-history.ar'
import { ar as securityVaultAr } from '../src/i18n/catalogs/lanes/l5-security-vault.ar'
import { formatMessage, validateMessage } from '../src/i18n/plural'

/**
 * Remaining Arabic work, part 2 (lane 19). The weaknesses "days recorded" line must agree in
 * gender and number with its noun in every plural form, and a count written into a plural or a
 * plain placeholder follows the member's numerals preference.
 */
describe('a11.weaknessHistory.days in Arabic', () => {
  const template = weaknessHistoryAr['a11.weaknessHistory.days']!
  const say = (count: number) =>
    formatMessage(template, { count }, 'ar', 'latn', 'a11.weaknessHistory.days')

  it('has all six categories, so the validator accepts it', () => {
    expect(validateMessage('ar', template)).toEqual([])
  })

  it('agrees with the noun in each form', () => {
    expect(say(0)).toBe('لا أيام مسجّلة')
    expect(say(1)).toBe('يوم واحد مسجّل')
    expect(say(2)).toBe('يومان مسجّلان')
    expect(say(3)).toContain('أيام مسجّلة')
    expect(say(11)).toContain('يومًا مسجّلًا')
    expect(say(100)).toContain('يوم مسجّل')
    expect(say(100)).not.toContain('مسجّلة')
  })
})

describe('numerals preference in Arabic count messages', () => {
  it('writes the count in Arabic-Indic digits when the member chose them', () => {
    const out = formatMessage(
      '{count, plural, one {# يوم} other {# يوم}}',
      { count: 3 },
      'ar',
      'arab',
    )
    expect(out).toBe('٣ يوم')
  })

  it('writes the count in Western digits when the member chose them', () => {
    const out = formatMessage(
      '{count, plural, one {# يوم} other {# يوم}}',
      { count: 3 },
      'ar',
      'latn',
    )
    expect(out).toBe('3 يوم')
  })
})

describe('telemetry and log copy take numbers, not pre-written digits', () => {
  it('the quarterly sample sentence carries its three counts as values', () => {
    const template = securityVaultAr['telemetry.sample.body']!
    const out = formatMessage(
      template,
      { traces: 3, crashes: 4, events: 5 },
      'ar',
      'latn',
      'telemetry.sample.body',
    )
    expect(out).toContain('3 مقطع')
    expect(out).toContain('4 تقرير عطل')
    expect(out).toContain('5 حدثاً')
    expect(out).not.toContain('{')
  })

  it('the debug log lifetime takes the minutes as a value', () => {
    const template = securityVaultAr['logs.debug.ttl']!
    const out = formatMessage(template, { minutes: 60 }, 'ar', 'latn', 'logs.debug.ttl')
    expect(out).toContain('60 دقيقة')
    expect(out).not.toContain('{')
  })
})
