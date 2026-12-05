/**
 * teachingCopy shows the translation when there is one, and the registry's English only when the
 * translator has no such key. A translator with no key hands the key back; an empty value is also
 * treated as missing.
 */
import { describe, expect, it } from 'vitest'
import { teachingCopy, type CopyTranslate } from '../src/components/teaching-copy'

const catalog: Record<string, string> = {
  'tch.sys.blocked.label': 'التدريب بالكتل',
  'tch.session.system': 'هذه الجلسة تتبع: {system}',
  'tch.empty': '',
}

const translate: CopyTranslate = (key, params) => {
  const value = catalog[key]
  if (value === undefined) return key
  if (!params) return value
  return Object.entries(params).reduce(
    (text, [name, replacement]) => text.replace(`{${name}}`, String(replacement)),
    value,
  )
}

describe('teachingCopy', () => {
  it('returns the translation when the key is in the catalog', () => {
    expect(teachingCopy(translate, 'tch.sys.blocked.label', 'Blocked practice')).toBe(
      'التدريب بالكتل',
    )
  })

  it('returns the fallback when the translator hands the key back', () => {
    expect(
      teachingCopy(translate, 'tch.sys.adaptive-new-dose.label', 'Adaptive new-card dose'),
    ).toBe('Adaptive new-card dose')
  })

  it('returns the fallback when the translated value is empty', () => {
    expect(teachingCopy(translate, 'tch.empty', 'Fallback words')).toBe('Fallback words')
  })

  it('passes the parameters through to the translator', () => {
    expect(
      teachingCopy(translate, 'tch.session.system', 'This session follows: Blocked practice', {
        system: 'التدريب بالكتل',
      }),
    ).toBe('هذه الجلسة تتبع: التدريب بالكتل')
  })
})
