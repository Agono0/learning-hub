/**
 * teachingCopy shows the translation when there is one, and the registry's English only when the
 * translator has no such key. A translator with no key hands the key back; an empty value is also
 * treated as missing.
 *
 * The words come from the teaching catalog, not typed here, so a copy change cannot leave this
 * file asserting an old sentence.
 */
import { describe, expect, it } from 'vitest'
import { teachingCopy, type CopyTranslate } from '../src/components/teaching-copy'
import { ar } from '../../../packages/core/src/i18n/catalogs/lanes/tch-teaching.ar'
import { en } from '../../../packages/core/src/i18n/catalogs/lanes/tch-teaching'

const catalog: Record<string, string> = {
  'tch.sys.blocked.label': ar['tch.sys.blocked.label'],
  'tch.session.system': ar['tch.session.system'],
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
    const blocked = 'tch.sys.blocked.label'
    expect(teachingCopy(translate, blocked, en[blocked])).toBe(ar[blocked])
  })

  it('returns the fallback when the translator hands the key back', () => {
    const dose = 'tch.sys.adaptive-new-dose.label'
    expect(teachingCopy(translate, dose, en[dose])).toBe(en[dose])
  })

  it('returns the fallback when the translated value is empty', () => {
    expect(teachingCopy(translate, 'tch.empty', 'fallback-value')).toBe('fallback-value')
  })

  it('passes the parameters through to the translator', () => {
    const session = 'tch.session.system'
    const blocked = 'tch.sys.blocked.label'
    expect(teachingCopy(translate, session, en[session], { system: ar[blocked] })).toBe(
      ar[session].replace('{system}', ar[blocked]),
    )
  })
})
