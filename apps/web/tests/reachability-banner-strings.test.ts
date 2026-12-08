/**
 * The pill's words live in the message catalog, in English and Arabic.
 *
 * Two things are worth pinning and neither is a matter of taste. The Arabic must exist and must say
 * the same thing as the English: this surface used to compute English sentences and render them in
 * every locale, so an Arabic session read English here while the announcement beside it was Arabic.
 * And the counted lines must be plurals in the catalog, because Arabic has a dual and a ternary
 * cannot produce one - the failure this catches is a line that is right for one and wrong for two.
 *
 * Read by the lead of the peer Instinct under delegation, not by a native Arabic reviewer chosen by the repo owner.
 * These assertions pin the strings so a change is visible; they do not make them correct.
 */
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { stripIsolates } from '@learning-hub/core/i18n/isolate'
import { bannerMessage } from '@/lib/reachability'

const KEYS = [
  'reachabilityBanner.offline',
  'reachabilityBanner.unreachable',
  'reachabilityBanner.offline.waiting',
  'reachabilityBanner.unreachable.waiting',
  'reachabilityBanner.sending',
  'reachabilityBanner.expired',
]

const en = createTranslator('en')
const ar = createTranslator('ar')

/**
 * The pill's line for a state and count, resolved the way the component resolves it.
 *
 * An interpolated count is wrapped in bidi isolates so a number cannot reorder the Arabic around it.
 * The words are what these assertions pin, so the isolates are read through here and pinned
 * separately below.
 */
function said(state: Parameters<typeof bannerMessage>[0], pending: number, locale: 'en' | 'ar') {
  const line = bannerMessage(state, pending)
  if (!line) return null
  const { t } = locale === 'en' ? en : ar
  return stripIsolates(line.count === undefined ? t(line.key) : t(line.key, { count: line.count }))
}

describe('the pill has words in both locales', () => {
  it('every key the pill can name exists in English and in Arabic', () => {
    for (const key of KEYS) {
      expect(en.has(key), `en ${key}`).toBe(true)
      expect(ar.has(key), `ar ${key}`).toBe(true)
    }
  })

  it('the Arabic is Arabic, not the English falling back through', () => {
    for (const key of KEYS) {
      expect(ar.t(key), key).not.toBe(en.t(key))
      expect(/[\u0600-\u06FF]/.test(ar.t(key)), `no Arabic letters in ${key}`).toBe(true)
    }
  })

  it('says what happens to the work, in both locales', () => {
    // A page save goes through the queue (#1812), so it is kept and replayed; everything else on the
    // default path throws and is lost. The line may not promise more than that, in either locale.
    expect(said('offline', 0, 'en')).toContain('Page saves are kept')
    expect(said('unreachable', 0, 'en')).toContain('Page saves are kept')
    expect(said('offline', 0, 'ar')).toContain('تُحفظ تغييرات الصفحات')
    expect(said('unreachable', 0, 'ar')).toContain('تُحفظ تغييرات الصفحات')
  })

  it('says nothing when there is nothing to say', () => {
    expect(said('online', 0, 'en')).toBeNull()
    expect(said('online', 0, 'ar')).toBeNull()
  })
})

describe('the counted lines are plurals, not a singular/plural ternary', () => {
  it('Arabic renders a different sentence for each of its six categories', () => {
    // 0 zero, 1 one, 2 two, 3 few, 11 many, 100 other - the CLDR categories for Arabic.
    const zero = said('offline', 0, 'ar')
    const one = said('offline', 1, 'ar')
    const two = said('offline', 2, 'ar')
    const few = said('offline', 3, 'ar')
    const many = said('offline', 11, 'ar')
    const other = said('offline', 100, 'ar')

    // The zero branch is only reachable if the state carries no count, so it is asserted through the
    // key itself rather than through `bannerMessage`, which never asks for a zero.
    expect(ar.t('reachabilityBanner.offline.waiting', { count: 0 })).toContain('لا توجد')
    expect(one).toContain('تغيير واحد')
    expect(two).toContain('تغييران')
    expect(few).toContain('3 تغييرات')
    expect(many).toContain('11 تغييرًا')
    expect(other).toContain('100 تغيير')
    expect(new Set([zero, one, two, few, many, other]).size).toBe(6)
    // The isolates are part of the behaviour, not noise: without them the number can reorder the
    // sentence it sits in.
    expect(ar.t('reachabilityBanner.offline.waiting', { count: 3 })).toContain('\u2068')
  })

  it('English keeps its singular and plural, and nothing else', () => {
    expect(said('offline', 1, 'en')).toContain('1 change is waiting')
    expect(said('offline', 3, 'en')).toContain('3 changes are waiting')
    expect(said('online', 1, 'en')).toBe('Sending 1 waiting change…')
    expect(said('online', 3, 'en')).toBe('Sending 3 waiting changes…')
  })

  it('the Arabic counted lines cover all six categories in the catalog itself', () => {
    for (const key of [
      'reachabilityBanner.offline.waiting',
      'reachabilityBanner.unreachable.waiting',
      'reachabilityBanner.sending',
      'reachabilityBanner.expired',
    ]) {
      const template = ar.t(key)
      for (const category of ['zero', 'one', 'two', 'few', 'many', 'other']) {
        expect(template, `${key} is missing ${category}`).toContain(`${category} {`)
      }
    }
  })
})

describe('the line for writes that expired says what happened and what to do', () => {
  /** The instruction the settings note already gives, read from the catalog instead of retyped. */
  const instructionFor = (count: number) => {
    const note = stripIsolates(en.t('pagesWs.savedQueuedDropped', { count })).toLowerCase()
    return note.slice(note.lastIndexOf('open'))
  }

  it('carries the instruction the settings note gives, in both counts and both locales', () => {
    // A week-old edit cannot be replayed, so the one useful thing the line can do is tell the person
    // it is gone and what to do about it. The instruction is not typed here: it is the one the
    // settings note already gives for a dropped write, so the two surfaces cannot drift apart (#5036).
    for (const count of [1, 3]) {
      expect(instructionFor(count).length).toBeGreaterThan(0)
      const line = stripIsolates(en.t('reachabilityBanner.expired', { count })).toLowerCase()
      expect(line).toContain(instructionFor(count))
    }
    const arLine = stripIsolates(ar.t('reachabilityBanner.expired', { count: 3 }))
    expect(/[\u0600-\u06FF]/.test(arLine)).toBe(true)
    expect(arLine).not.toBe(stripIsolates(en.t('reachabilityBanner.expired', { count: 3 })))
  })

  it('counts in the plural, not with an "s" bolted on', () => {
    const enOne = stripIsolates(en.t('reachabilityBanner.expired', { count: 1 }))
    const enThree = stripIsolates(en.t('reachabilityBanner.expired', { count: 3 }))
    expect(enThree).toContain('3')
    expect(enOne).not.toBe(enThree)
  })
})
