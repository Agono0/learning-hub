/** Collaboration digest (spec 09 COL-039). */
import { describe, expect, it } from 'vitest'
import {
  DIGEST_PREVIEW_LENGTH,
  DIGEST_SECTION_LIMIT,
  buildDigest,
  digestEnabled,
  digestPreview,
  nextDigestAt,
  pendingDigestEvents,
  shiftForQuietHours,
  type DigestEvent,
} from '../src/notification-center/digest'

const at = (offset: number) => 1_000 + offset
const event = (over: Partial<DigestEvent> = {}): DigestEvent => ({
  id: 'e1',
  section: 'mentions',
  pageId: 'p1',
  summary: 'Nour mentioned you on Plans',
  preview: 'Could you look at the rollout section?',
  at: at(1),
  ...over,
})

const build = (events: DigestEvent[], visible: string[] = ['p1']) =>
  buildDigest({
    events,
    visiblePageIds: new Set(visible),
    periodStart: 0,
    periodEnd: 10_000,
  })

describe('what a digest carries', () => {
  it('is null when there is nothing to say', () => {
    expect(build([])).toBeNull()
    expect(build([event({ delivered: true })])).toBeNull()
  })

  it('leaves out events about pages the recipient can no longer open', () => {
    expect(build([event({ pageId: 'gone' })])).toBeNull()
    expect(build([event()])?.sections[0].items).toHaveLength(1)
  })

  it('leaves out events outside the period and already delivered ones', () => {
    expect(build([event({ at: 50_000 })])).toBeNull()
    expect(pendingDigestEvents([event({ delivered: true }), event()])).toHaveLength(1)
  })

  it('caps a section at five items and keeps the total for "see all"', () => {
    const events = Array.from({ length: 8 }, (_, index) =>
      event({ id: `e${index}`, summary: `Mention ${index}` }),
    )
    const digest = build(events)
    expect(digest?.sections[0].items).toHaveLength(DIGEST_SECTION_LIMIT)
    expect(digest?.sections[0].total).toBe(8)
    expect(digest?.deliveredIds).toHaveLength(8)
    expect(digest?.lines).toContain('see all 8')
  })

  it('summarizes settled items in one line instead of listing them', () => {
    const digest = build([
      event({ id: 'a', section: 'reviewRequests', summary: 'Review requested on Plans' }),
      event({
        id: 'b',
        section: 'reviewRequests',
        settled: true,
        summary: 'Review declined on Plans',
      }),
      event({ id: 'c', section: 'reviewRequests', settled: true, summary: 'Review done on Plans' }),
    ])
    const section = digest?.sections[0]
    expect(section?.items).toHaveLength(1)
    expect(section?.settledLine).toBe('2 requests settled')
  })

  it('keeps the preview short and single line', () => {
    const long = `${'word '.repeat(60)}end`
    expect(digestPreview(long)?.length).toBeLessThanOrEqual(DIGEST_PREVIEW_LENGTH + 1)
    expect(digestPreview('a\n\nb   c')).toBe('a b c')
    expect(digestPreview('   ')).toBeNull()
  })
})

describe('when a digest runs', () => {
  it('steps an hourly digest by an hour and a daily one to the local hour', () => {
    const now = new Date(2026, 11, 1, 6, 0, 0).getTime()
    expect(nextDigestAt({ frequency: 'hourly', localHour: 8, now, lastRunAt: null })).toBe(
      now + 60 * 60 * 1000,
    )
    const nextDaily = nextDigestAt({ frequency: 'daily', localHour: 8, now, lastRunAt: null })
    expect(new Date(nextDaily).getHours()).toBe(8)
    expect(nextDaily).toBeGreaterThan(now)
  })

  it('shifts out of quiet hours instead of dropping the digest', () => {
    expect(shiftForQuietHours({ at: 1_000, quietUntil: null })).toBe(1_000)
    expect(shiftForQuietHours({ at: 1_000, quietUntil: 5_000 })).toBe(5_000)
    expect(shiftForQuietHours({ at: 6_000, quietUntil: 5_000 })).toBe(6_000)
  })

  it('still gives the in-app entry when email is off', () => {
    expect(digestEnabled({ frequency: null, emailEnabled: true })).toEqual({
      send: false,
      inApp: false,
      email: false,
    })
    expect(digestEnabled({ frequency: 'daily', emailEnabled: false })).toEqual({
      send: true,
      inApp: true,
      email: false,
    })
    expect(digestEnabled({ frequency: 'hourly', emailEnabled: true })).toEqual({
      send: true,
      inApp: true,
      email: true,
    })
  })
})

import { digestDue, inboxToDigestEvents } from '../src/notification-center/digest'

describe('digest schedule and inbox mapping', () => {
  const HOUR = 60 * 60 * 1000
  it('is off when the person chose off', () => {
    expect(
      digestDue({ prefs: { frequency: 'off', hour: 9 }, now: 1e12, lastRunAt: null, held: false }),
    ).toEqual({ due: false, nextAt: null })
  })
  it('an hourly digest is due an hour after the last, and never before', () => {
    const base = { prefs: { frequency: 'hourly' as const, hour: 9 }, held: false }
    expect(digestDue({ ...base, now: 1e12 + 30 * 60_000, lastRunAt: 1e12 }).due).toBe(false)
    expect(digestDue({ ...base, now: 1e12 + HOUR, lastRunAt: 1e12 }).due).toBe(true)
  })
  it('a held digest is not due, and is due again once the hold ends', () => {
    const base = {
      prefs: { frequency: 'hourly' as const, hour: 9 },
      now: 1e12 + 2 * HOUR,
      lastRunAt: 1e12,
    }
    expect(digestDue({ ...base, held: true }).due).toBe(false)
    expect(digestDue({ ...base, held: false }).due).toBe(true)
  })
  it('maps unread threads to sections and skips read ones', () => {
    const entry = {
      pageId: 'p1',
      pageTitle: 'Plan',
      commentCount: 2,
      resolved: false,
      unread: true,
      lastActivityAt: 5,
      preview: 'hi',
    }
    const events = inboxToDigestEvents([
      { ...entry, threadId: 'a', memberships: ['mentions', 'replies'] },
      { ...entry, threadId: 'b', memberships: ['replies'] },
      { ...entry, threadId: 'c', memberships: ['replies'], resolved: true },
      { ...entry, threadId: 'd', memberships: ['mentions'], unread: false },
    ])
    expect(events.map((e) => [e.section, e.settled ?? false])).toEqual([
      ['mentions', false],
      ['replies', false],
      ['resolutions', true],
    ])
  })
})
