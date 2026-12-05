/**
 * The host tools panel renders the controls it claims (spec SOC-1301 to SOC-1304).
 *
 * Real markup through renderToStaticMarkup, in the house style: no browser, no jsdom. What this
 * proves is that the panel shows a host the controls, withholds them from a member, and says the
 * room in Arabic as well as English. It does not prove the layout fits; scripts/rooms-render-proof.mjs
 * loads this markup in Chrome and measures that.
 */
import { describe, expect, it } from 'vitest'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createTranslator } from '@learning-hub/core/i18n/index'
import type { StudyRoomState } from '@learning-hub/core/online'
import { RoomHostPanel } from '../src/components/rooms/RoomHostPanel'

const room = {
  code: 'ABC234',
  title: 'Arabic reading circle',
  topic: 'Unit 4',
  timerMode: 'pomodoro',
  pomodoroWorkMinutes: 25,
  pomodoroBreakMinutes: 5,
  isBreak: false,
  timer: { status: 'idle', startedAtMs: null, durationMs: 0, startedBy: null, permission: 'host' },
  hostId: 'h1',
  capacity: 5,
  locked: true,
  queue: [
    { id: 'q1', alias: 'Sara', requestedAt: 1, offeredAt: null },
    { id: 'q2', alias: 'Omar', requestedAt: 2, offeredAt: 3 },
  ],
  mutedIds: ['p2'],
  removedIds: [],
  coHostIds: ['p3'],
  participants: [
    {
      id: 'h1',
      alias: 'Ahmed',
      status: 'studying',
      streak: 4,
      cardsReviewed: 31,
      joinedAt: '2026-12-02T20:00:00.000Z',
      verified: true,
    },
    {
      id: 'p2',
      alias: 'Mahmoud',
      status: 'studying',
      streak: 1,
      cardsReviewed: 4,
      joinedAt: '2026-12-02T20:01:00.000Z',
    },
    {
      id: 'p3',
      alias: 'Layla',
      status: 'break',
      streak: 9,
      cardsReviewed: 120,
      joinedAt: '2026-12-02T20:02:00.000Z',
      verified: true,
    },
  ],
} as unknown as StudyRoomState

function render(locale: 'en' | 'ar', ownId: string | null) {
  const { t } = createTranslator(locale)
  return renderToStaticMarkup(
    React.createElement(RoomHostPanel, { room, ownId, t, onAction: () => {} }),
  )
}

describe('the room host panel', () => {
  it('shows the host the seats, the lock, the roster controls and the waiting list', () => {
    const html = render('en', 'h1')
    expect(html).toContain('Host tools')
    expect(html).toContain('3 of 5 seats taken')
    expect(html).toContain('Unlock the room')
    expect(html).toContain('Remove a seat')
    expect(html).toContain('Add a seat')
    expect(html).toContain('Mute')
    expect(html).toContain('Make co-host')
    expect(html).toContain('Remove')
    expect(html).toContain('Muted')
    expect(html).toContain('Remove co-host')
    // One button per waiting person; each carries the words twice, once as its accessible name.
    expect(html.match(/aria-label="Let in:/g) ?? []).toHaveLength(2)
    expect(html).toContain('Seat offered')
    expect(html).toContain('Position 1 of 2')
  })

  it('does not offer the host tools to a member who is not hosting', () => {
    const html = render('en', 'p2')
    expect(html).toContain('Host tools')
    expect(html).not.toContain('Let in')
    expect(html).not.toContain('Make co-host')
    expect(html).not.toContain('Remove co-host')
    expect(html).toContain('disabled')
  })

  it('says the same panel in Arabic', () => {
    // A number inside an RTL sentence is bidi-isolated, so the markup carries isolate marks around
    // it. They are not visible text; the comparison drops them.
    const html = render('ar', 'h1').replace(/[\u2066-\u2069\u200e\u200f]/g, '')
    expect(html).toContain('أدوات المضيف')
    expect(html).toContain('المقاعد المشغولة: 3 من 5')
    expect(html).toContain('اسمح بالدخول')
    expect(html).toContain('افتح الغرفة')
    expect(html).not.toMatch(/rooms\.[a-z]/i)
  })
})
