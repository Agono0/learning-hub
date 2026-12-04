/**
 * Learning HUB: the empty inbox's counted sentences in Arabic (ITG-007, FMT-004).
 *
 * The English templates read fine with any count, so they stay flat. Arabic
 * does not: the verb has to agree with the person, and the counted noun takes a
 * different form for zero, one, two, three to ten, and eleven and up. A single
 * "{count} deferred" template would be wrong for most of those, which is the
 * kind of wrong a reader notices immediately and a screenshot of count 4 hides.
 * These cases pin one number per CLDR category so a later edit to the templates
 * cannot quietly collapse them back into one form.
 */
import { describe, expect, it } from 'vitest'
import { createTranslator } from '../src/i18n/index'

const ar = createTranslator('ar').t
const en = createTranslator('en').t

// An Arabic message isolates the count it interpolates by default (LAN-003 rule 2), so the
// numbers below are wrapped in FSI/PDI; the agreement around them is what these cases test.
const iso = (text: string) => `\u2068${text}\u2069`

describe('the empty inbox in Arabic', () => {
  it('speaks about what the person cleared, in the person\u2019s own voice', () => {
    expect(ar('l6.inboxEmpty.cleared.title', { count: 0 })).toBe('لم تُنجز شيئًا اليوم.')
    expect(ar('l6.inboxEmpty.cleared.title', { count: 1 })).toBe('أنجزت واحدًا اليوم.')
    expect(ar('l6.inboxEmpty.cleared.title', { count: 2 })).toBe('أنجزت عنصرين اليوم.')
    expect(ar('l6.inboxEmpty.cleared.title', { count: 4 })).toBe(`أنجزت ${iso('4')} اليوم.`)
    expect(ar('l6.inboxEmpty.cleared.title', { count: 11 })).toBe(`أنجزت ${iso('11')} اليوم.`)
  })

  it('puts the count before the noun, with the agreement the number asks for', () => {
    expect(ar('l6.inboxEmpty.deferred.count', { count: 0 })).toBe('لا شيء مؤجّل.')
    expect(ar('l6.inboxEmpty.deferred.count', { count: 1 })).toBe('عنصر واحد مؤجّل.')
    expect(ar('l6.inboxEmpty.deferred.count', { count: 2 })).toBe('عنصران مؤجّلان.')
    expect(ar('l6.inboxEmpty.deferred.count', { count: 5 })).toBe(`${iso('5')} مؤجّلة.`)
    expect(ar('l6.inboxEmpty.deferred.waiting', { count: 2 })).toBe('عنصران مؤجّلان في الانتظار.')
    expect(ar('l6.inboxEmpty.deferred.waiting', { count: 12 })).toBe(
      `${iso('12')} مؤجّلة في الانتظار.`,
    )
  })

  it('leaves the English flat, because a count needs no agreement there', () => {
    expect(en('l6.inboxEmpty.cleared.title', { count: 1 })).toBe('Cleared 1 today.')
    expect(en('l6.inboxEmpty.deferred.count', { count: 2 })).toBe('2 deferred.')
  })
})
