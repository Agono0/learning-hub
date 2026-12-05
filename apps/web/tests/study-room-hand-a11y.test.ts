/**
 * Spec 09 page 100 (raise a hand in study rooms), accessibility: COL-1035.
 * The room queue and worker rules (COL-1030 to COL-1034) are not covered here.
 */
import { describe, expect, it } from 'vitest'
import {
  HAND_ANNOUNCE_MIN_INTERVAL_MS,
  decideAnnouncement,
  handAnnouncementText,
  handIconLabel,
  isRaiseHandShortcut,
  nextAnnouncementAt,
  newHandIds,
  queueDirection,
  type KeyPressLike,
} from '../src/study-room/hand-a11y'

const press = (overrides: Partial<KeyPressLike>): KeyPressLike => ({
  key: 'h',
  ctrlKey: false,
  metaKey: false,
  altKey: false,
  targetIsEditable: false,
  ...overrides,
})

describe('COL-1035 raise hand keyboard shortcut', () => {
  it('H raises or lowers the hand, in either case', () => {
    expect(isRaiseHandShortcut(press({ key: 'h' }))).toBe(true)
    expect(isRaiseHandShortcut(press({ key: 'H' }))).toBe(true)
  })

  it('does not fire while the member is typing in a field', () => {
    expect(isRaiseHandShortcut(press({ targetIsEditable: true }))).toBe(false)
  })

  it('does not fire with a modifier, so browser shortcuts keep working', () => {
    expect(isRaiseHandShortcut(press({ ctrlKey: true }))).toBe(false)
    expect(isRaiseHandShortcut(press({ metaKey: true }))).toBe(false)
    expect(isRaiseHandShortcut(press({ altKey: true }))).toBe(false)
  })

  it('ignores other keys', () => {
    expect(isRaiseHandShortcut(press({ key: 'j' }))).toBe(false)
  })
})

describe('COL-1035 announcement rate', () => {
  it('speaks a new hand at once when nothing was spoken yet', () => {
    const d = decideAnnouncement(['h1'], null, 1000)
    expect(d.speak).toBe(true)
    expect(d.pending).toEqual([])
    expect(d.lastAnnouncedAt).toBe(1000)
  })

  it('holds a hand that arrives inside the five-second window, then speaks it once', () => {
    const first = decideAnnouncement(['h1'], null, 1000)
    const second = decideAnnouncement(['h2'], first.lastAnnouncedAt, 1000 + 4_999)
    expect(second.speak).toBe(false)
    expect(second.pending).toEqual(['h2'])
    const third = decideAnnouncement(second.pending, second.lastAnnouncedAt, 1000 + 5_000)
    expect(third.speak).toBe(true)
    expect(third.pending).toEqual([])
  })

  it('never speaks more than once in any five-second window', () => {
    let last: number | null = null
    let pending: string[] = []
    const spokenAt: number[] = []
    // A hand arrives every second for 30 seconds.
    for (let t = 0; t <= 30_000; t += 1_000) {
      pending = [...pending, `h${t}`]
      const d = decideAnnouncement(pending, last, t)
      if (d.speak) spokenAt.push(t)
      pending = d.pending
      last = d.lastAnnouncedAt
    }
    for (let i = 1; i < spokenAt.length; i++) {
      expect(spokenAt[i] - spokenAt[i - 1]).toBeGreaterThanOrEqual(HAND_ANNOUNCE_MIN_INTERVAL_MS)
    }
    // Spoken at 0, 5, 10, 15, 20, 25 and 30 seconds.
    expect(spokenAt).toEqual([0, 5_000, 10_000, 15_000, 20_000, 25_000, 30_000])
  })

  it('says nothing when no hand is waiting', () => {
    expect(decideAnnouncement([], 1000, 9_000).speak).toBe(false)
  })

  it('schedules the next check at the end of the window', () => {
    expect(nextAnnouncementAt(1, 1000, 2000)).toBe(1000 + HAND_ANNOUNCE_MIN_INTERVAL_MS)
    expect(nextAnnouncementAt(0, 1000, 2000)).toBe(2000)
  })

  it('finds only the hands that are new since the last queue', () => {
    expect(newHandIds(['a', 'b'], ['a', 'b', 'c', 'd'])).toEqual(['c', 'd'])
    expect(newHandIds(['a'], ['a'])).toEqual([])
  })
})

describe('COL-1035 labels and direction', () => {
  it('the icon has a text label in English and Arabic', () => {
    expect(handIconLabel('en')).toBe('Hand raised')
    expect(handIconLabel('ar')).toBe('يد مرفوعة')
  })

  it('one hand and several hands are announced in both languages', () => {
    expect(handAnnouncementText(1, 'en')).toBe('A new hand is raised.')
    expect(handAnnouncementText(3, 'en')).toBe('New hands are raised: 3.')
    expect(handAnnouncementText(1, 'ar')).toContain('يد جديدة')
    expect(handAnnouncementText(3, 'ar')).toContain('٣')
  })

  it('the queue reads right to left in an Arabic room', () => {
    expect(queueDirection('ar')).toBe('rtl')
    expect(queueDirection('en')).toBe('ltr')
  })
})
