/** @file packages/core/tests/announce.test.ts — what a reader hears when a setting changes (BIN-004). */
import { describe, expect, it } from 'vitest'
import { changeAnnouncement } from '../src/state/announce'

describe('changeAnnouncement', () => {
  it('announces the feature and its new state, politely', () => {
    expect(changeAnnouncement({ label: 'Notifications', previous: 'off', next: 'on' })).toEqual({
      key: 'a16.state.changed',
      params: { label: 'Notifications', state: 'on' },
      politeness: 'polite',
    })
  })

  it('says nothing when the value did not change', () => {
    expect(changeAnnouncement({ label: 'Notifications', previous: 'on', next: 'on' })).toBeNull()
  })

  it('is never assertive', () => {
    const result = changeAnnouncement({ label: 'Quiet hours', previous: 'on', next: 'off' })
    expect(result?.politeness).toBe('polite')
import { describe, expect, it } from 'vitest'
import { createAnnouncerQueue, dequeueAnnouncement, enqueueAnnouncement } from '../src/a11y/wcag'
import { MAX_ANNOUNCEMENT_LENGTH, clampAnnouncement } from '../src/announce/policy'
import { createConnectivityGate } from '../src/announce/save'

describe('announcement policy (16.52 LNS-001)', () => {
  it('collapses whitespace and ignores empty text', () => {
    expect(clampAnnouncement('  Saved,\n  Chapter   3  ')).toBe('Saved, Chapter 3')
    expect(clampAnnouncement('   ')).toBe('')
  })

  it('keeps text up to the limit and cuts longer text at a word edge', () => {
    const exact = 'a'.repeat(MAX_ANNOUNCEMENT_LENGTH)
    expect(clampAnnouncement(exact)).toBe(exact)
    const long = `${'word '.repeat(40)}end`
    const cut = clampAnnouncement(long)
    expect(cut.length).toBeLessThanOrEqual(MAX_ANNOUNCEMENT_LENGTH)
    expect(cut.endsWith('…')).toBe(true)
    expect(cut).not.toMatch(/wor…$/)
  })

  it('the queue speaks the same text once inside the dedupe window and again after it', () => {
    let q = createAnnouncerQueue()
    q = enqueueAnnouncement(q, 'Saved', 'polite', 1000)
    q = dequeueAnnouncement(q).state
    const again = enqueueAnnouncement(q, 'Saved', 'polite', 2499)
    expect(again).toBe(q)
    const later = enqueueAnnouncement(q, 'Saved', 'polite', 2500)
    expect(later.queue).toHaveLength(1)
  })
})

describe('connectivity gate (16.52 LNS-002 rule 8)', () => {
  it('does not speak the first reading', () => {
    const g = createConnectivityGate()
    expect(g.change(true, 0)).toBeNull()
  })

  it('speaks a drop once and the return once', () => {
    const g = createConnectivityGate(1000)
    g.change(true, 0)
    expect(g.change(false, 5000)).toBe('offline')
    expect(g.change(false, 5100)).toBeNull()
    expect(g.change(true, 9000)).toBe('online')
  })

  it('five flaps inside ten seconds speak once', () => {
    const g = createConnectivityGate()
    g.change(true, 0)
    const said = [false, true, false, true, false].map((on, i) => g.change(on, 20_000 + i * 1000))
    expect(said.filter(Boolean)).toHaveLength(1)
  })
})
