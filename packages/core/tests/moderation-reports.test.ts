/** Group level reports: the subject, the attachments, the receipt and the routing (SOC-2101 to 2105). */
import { describe, expect, it } from 'vitest'
import {
  MAX_ATTACHMENTS,
  MAX_NOTE,
  MAX_OPEN_REPORTS,
  autoSuspends,
  checkReport,
  mayReadReport,
  needsInformation,
  openLimitRefusal,
  patternNotice,
  receiptText,
  reporterNotice,
  routingFor,
  subjectTold,
  validCategory,
  validSubject,
} from '../src/moderation/reports'

describe('the subject', () => {
  it('is one of group, room or person, and a category from the fixed list', () => {
    expect(validSubject('group')).toBe(true)
    expect(validSubject('everyone')).toBe(false)
    expect(validCategory('harassment')).toBe(true)
    expect(validCategory('annoying')).toBe(false)
    expect(checkReport({ subjectKind: 'room', subjectId: 'r1', category: 'spam' }).ok).toBe(true)
    expect(checkReport({ subjectKind: 'nope', subjectId: 'x', category: 'spam' })).toEqual({
      ok: false,
      error: { code: 'bad_subject' },
    })
  })
})

describe('attachments and the note', () => {
  it('takes up to ten message ids and refuses more', () => {
    expect(MAX_ATTACHMENTS).toBe(10)
    const ids = Array.from({ length: 10 }, (_, i) => `m${i}`)
    expect(
      checkReport({ subjectKind: 'group', subjectId: 'g1', category: 'spam', attachments: ids }).ok,
    ).toBe(true)
    expect(
      checkReport({
        subjectKind: 'group',
        subjectId: 'g1',
        category: 'spam',
        attachments: [...ids, 'm11'],
      }),
    ).toEqual({ ok: false, error: { code: 'too_many_attachments', max: 10 } })
  })

  it('keeps the reporter note the only free text, up to 1000 characters', () => {
    expect(MAX_NOTE).toBe(1000)
    expect(
      checkReport({
        subjectKind: 'person',
        subjectId: 'ann',
        category: 'other',
        note: 'x'.repeat(1001),
      }),
    ).toEqual({ ok: false, error: { code: 'note_too_long', max: 1000 } })
  })
})

describe('the open limit', () => {
  it('refuses past five open reports and lists them', () => {
    expect(MAX_OPEN_REPORTS).toBe(5)
    expect(openLimitRefusal(['a', 'b']).ok).toBe(true)
    expect(openLimitRefusal(['a', 'b', 'c', 'd', 'e'])).toEqual({
      ok: false,
      error: { code: 'too_many_open', openIds: ['a', 'b', 'c', 'd', 'e'] },
    })
  })
})

describe('routing', () => {
  it('sends a report about a leader or an officer outside the group', () => {
    expect(routingFor('leader')).toBe('moderation')
    expect(routingFor('officer')).toBe('moderation')
    expect(routingFor('member')).toBe('group')
    expect(reporterNotice('moderation')).toBe('went_outside')
    expect(subjectTold()).toBe(false)
  })
})

describe('the receipt', () => {
  it('states the no outcome rule, the anonymity and carries no reported content', () => {
    const text = receiptText({ id: 'rep_1', at: Date.UTC(2026, 11, 1, 9, 0) })
    expect(text).toContain('rep_1')
    expect(text).toContain('will not be told what action was taken')
    expect(text).toContain('not visible to the person you reported')
    expect(text).not.toContain('spam message body')
  })

  it('keeps a needs information report open and never suspends by itself', () => {
    expect(needsInformation('needs_information')).toBe(true)
    expect(patternNotice(2)).toBeNull()
    expect(patternNotice(3)).toBe('pattern')
    expect(autoSuspends()).toBe(false)
  })
})

describe('who may read', () => {
  it('is the moderation path only, never a leader', () => {
    expect(mayReadReport('moderator')).toBe(true)
    expect(mayReadReport('leader')).toBe(false)
    expect(mayReadReport('officer')).toBe(false)
    expect(mayReadReport('member')).toBe(false)
  })
})
