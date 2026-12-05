/**
 * Spec 16/52 rules 2 to 4 and 16.76 UIC-003 rule 3: the provider announces through the core queue,
 * so a repeat inside the dedupe window is spoken once, an assertive message goes first, and a flood
 * is capped. These are the numbers the specs name, not defaults chosen here.
 */
import { describe, expect, it } from 'vitest'
import {
  newAnnouncerQueue,
  queueAnnouncement,
  takeNextAnnouncement,
} from '@/ui/live-announcer-queue'

describe('live announcer queue', () => {
  it('speaks a repeat inside the 1500 ms window once and again after it', () => {
    let q = newAnnouncerQueue()
    const t0 = 1_000_000
    const first = queueAnnouncement(q, 'Progress saved', 'polite', t0)
    expect(first.accepted).toBe(true)
    q = first.state

    const inside = queueAnnouncement(q, 'Progress saved', 'polite', t0 + 1499)
    expect(inside.accepted).toBe(false)
    expect(inside.refused).toBe('duplicate')
    q = inside.state

    const after = queueAnnouncement(q, 'Progress saved', 'polite', t0 + 1501)
    expect(after.accepted).toBe(true)
    expect(after.state.queue).toHaveLength(2)
  })

  it('refuses empty and space-only text', () => {
    const q = newAnnouncerQueue()
    const empty = queueAnnouncement(q, '   ', 'polite', 1)
    expect(empty.accepted).toBe(false)
    expect(empty.refused).toBe('empty')
    expect(empty.state.queue).toHaveLength(0)
  })

  it('puts an assertive message ahead of the polite ones already waiting', () => {
    let q = newAnnouncerQueue()
    for (let i = 0; i < 3; i++) q = queueAnnouncement(q, `Polite ${i}`, 'polite', 1000 + i).state
    q = queueAnnouncement(q, 'Session timed out', 'assertive', 1010).state
    expect(q.queue[0]?.message).toBe('Session timed out')
    expect(q.queue[0]?.priority).toBe('assertive')
  })

  it('holds at most 20 and keeps the first 20 sent', () => {
    let q = newAnnouncerQueue()
    for (let i = 0; i < 25; i++)
      q = queueAnnouncement(q, `Notice ${i}`, 'polite', 1000 + i * 2000).state
    expect(q.queue).toHaveLength(20)
    expect(q.queue[0]?.message).toBe('Notice 0')
    expect(q.queue[19]?.message).toBe('Notice 19')
  })

  it('keeps the last 50 spoken as history and hands them out in order', () => {
    let q = newAnnouncerQueue()
    for (let i = 0; i < 60; i++) {
      q = queueAnnouncement(q, `Notice ${i}`, 'polite', 1000 + i * 2000).state
      const taken = takeNextAnnouncement(q)
      q = taken.state
      expect(taken.item?.message).toBe(`Notice ${i}`)
    }
    expect(q.history).toHaveLength(50)
    expect(q.history[0]?.message).toBe('Notice 59')
  })

  it('trims the text it speaks, so padding does not defeat the dedupe', () => {
    let q = newAnnouncerQueue()
    q = queueAnnouncement(q, '  Saved  ', 'polite', 1000).state
    expect(q.queue[0]?.message).toBe('Saved')
    const repeat = queueAnnouncement(q, 'Saved', 'polite', 1100)
    expect(repeat.refused).toBe('duplicate')
  })
})
