import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defaultNotificationPrefs } from '@learning-hub/core/notification-center'

const t = vi.hoisted(() => ({ apiGet: vi.fn(), apiSend: vi.fn(), isTauri: false }))
vi.mock('@/lib/transport', () => t)
vi.mock('@/platform/permissions', () => ({ requestPermission: vi.fn() }))

import { en as feed } from '@learning-hub/core/i18n/catalogs/lanes/l11b-calendar-feed'
import { checkAndDispatchReminders, deliverNotification } from '@/platform/reminders'

const candidate = {
  kind: 'daily_review',
  title: feed['l11b.feed.scope.due'],
  body: '12 cards are waiting',
  actionUrl: '/review',
} as never

let shown: Array<{ title: string; opts: unknown }>
function stubNotification(permission: 'granted' | 'denied') {
  shown = []
  class Notification {
    static permission = permission
    onclick: (() => void) | null = null
    constructor(title: string, opts: unknown) {
      shown.push({ title, opts })
    }
  }
  vi.stubGlobal(Notification.name, Notification)
  vi.stubGlobal('window', { Notification, focus: vi.fn(), location: { href: '' } })
}
const logCalls = () => t.apiSend.mock.calls.map((c) => c[0] as string)

describe('deliverNotification (browser path)', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('shows a notification when permission is granted', async () => {
    stubNotification('granted')
    expect(await deliverNotification(candidate)).toBe(true)
    expect(shown).toEqual([
      { title: feed['l11b.feed.scope.due'], opts: { body: '12 cards are waiting', icon: '/icon-192.png' } },
    ])
  })

  it('shows nothing when permission is not granted', async () => {
    stubNotification('denied')
    expect(await deliverNotification(candidate)).toBe(false)
    expect(shown).toEqual([])
  })

  it('returns false with no window', async () => {
    expect(await deliverNotification(candidate)).toBe(false)
  })
})

describe('checkAndDispatchReminders', () => {
  beforeEach(() => {
    t.apiGet.mockReset()
    t.apiSend.mockReset().mockResolvedValue({})
    stubNotification('granted')
  })
  afterEach(() => vi.unstubAllGlobals())

  const plan = (candidates: unknown[]) => ({ ok: true, candidates })
  const prefs = (p = defaultNotificationPrefs()) => ({ ok: true, prefs: p, deliveredToday: 0 })
  const route = (planBody: unknown, prefsBody: unknown) =>
    t.apiGet.mockImplementation(async (url: string) =>
      url === '/api/reminders/plan' ? planBody : prefsBody,
    )

  it('does nothing when the plan has no candidates', async () => {
    route(plan([]), prefs())
    expect(await checkAndDispatchReminders()).toBe(0)
    expect(t.apiSend).not.toHaveBeenCalled()
  })

  it('delivers only the first candidate per run and logs both ledgers', async () => {
    route(plan([candidate, { ...(candidate as object), title: 'second' }]), prefs())
    expect(await checkAndDispatchReminders()).toBe(1)
    expect(shown.map((s) => s.title)).toEqual([feed['l11b.feed.scope.due']])
    expect(logCalls()).toEqual(['/api/notifications/log', '/api/reminders/log'])
    expect(t.apiSend.mock.calls[0]![2]).toMatchObject({
      channel: 'review_due',
      decision: 'deliver',
    })
  })

  it('a suppressed decision is logged with its reason and nothing is shown', async () => {
    const off = { ...defaultNotificationPrefs(), masterEnabled: false }
    route(plan([candidate]), prefs(off))
    expect(await checkAndDispatchReminders()).toBe(0)
    expect(shown).toEqual([])
    expect(logCalls()).toEqual(['/api/notifications/log'])
    expect(t.apiSend.mock.calls[0]![2]).toMatchObject({ decision: 'suppress_master' })
  })

  it('respects the daily cap using deliveredToday', async () => {
    const p = defaultNotificationPrefs()
    route(plan([candidate]), { ok: true, prefs: p, deliveredToday: p.dailyCap })
    expect(await checkAndDispatchReminders()).toBe(0)
    expect(t.apiSend.mock.calls[0]![2]).toMatchObject({ decision: 'suppress_cap' })
  })

  it('returns 0 instead of throwing when the plan request fails', async () => {
    t.apiGet.mockRejectedValue(new Error('offline'))
    expect(await checkAndDispatchReminders()).toBe(0)
  })
})
