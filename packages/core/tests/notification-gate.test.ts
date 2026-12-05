import { describe, expect, it } from 'vitest'
import {
  CHANNEL_POLICY,
  NOTIFICATION_CHANNEL_IDS,
  buildDeepLink,
  buildSuppressionFeed,
  canSnooze,
  dueSnoozes,
  evaluateGate,
  notificationPrefsSchema,
  planCapSummary,
  resolveDailyCap,
  resolveDeepLink,
  snoozeUntil,
  sweepableEntries,
  type GateContext,
} from '../src'

const base = (o: Record<string, unknown> = {}) => notificationPrefsSchema.parse(o)
const ctx = (o: Partial<GateContext> = {}): GateContext => ({
  now: new Date('2026-03-10T12:00:00Z'),
  zone: 'UTC',
  osToday: 0,
  inAppToday: 0,
  osPermission: 'granted',
  ...o,
})

describe('gate order', () => {
  it('master beats everything', () => {
    const p = base({ masterEnabled: false, doNotDisturbUntil: '2026-03-11T00:00:00Z' })
    expect(evaluateGate('review_due', p, ctx()).decision).toBe('suppress_master')
  })
  it('dnd beats quiet hours', () => {
    const p = base({
      doNotDisturbUntil: '2026-03-11T00:00:00Z',
      quietHours: { enabled: true, start: '10:00', end: '14:00' },
    })
    expect(evaluateGate('review_due', p, ctx()).decision).toBe('suppress_dnd')
  })
  it('quiet hours use the named zone', () => {
    const p = base({ quietHours: { enabled: true, start: '22:00', end: '08:00' } })
    expect(evaluateGate('review_due', p, ctx()).decision).toBe('deliver')
    expect(evaluateGate('review_due', p, ctx({ zone: 'Asia/Tokyo' })).decision).toBe('deliver')
    expect(
      evaluateGate(
        'review_due',
        p,
        ctx({ zone: 'America/New_York', now: new Date('2026-03-10T05:00:00Z') }),
      ).decision,
    ).toBe('suppress_quiet_hours')
  })
  it('channel hours only narrow', () => {
    const p = base({ channelHours: { review_due: { start: '13:00', end: '18:00' } } })
    expect(evaluateGate('review_due', p, ctx()).decision).toBe('suppress_channel_hours')
    expect(evaluateGate('league', p, ctx()).decision).toBe('deliver')
  })
})

describe('cap, permission, time-sensitive', () => {
  it('cap blocks at the limit and counts surfaces separately', () => {
    const p = base({ dailyCap: 2 })
    expect(evaluateGate('review_due', p, ctx({ osToday: 2 })).decision).toBe('suppress_cap')
    expect(evaluateGate('review_due', p, ctx({ osToday: 2, osPermission: 'denied' })).surface).toBe(
      'in_app',
    )
  })
  it('time-sensitive skips only the cap', () => {
    const p = base({ dailyCap: 1, quietHours: { enabled: true, start: '10:00', end: '14:00' } })
    const pol = { review_due: { timeSensitive: true } }
    expect(evaluateGate('review_due', p, ctx({ osToday: 5, policy: pol })).decision).toBe(
      'suppress_quiet_hours',
    )
    const p2 = base({ dailyCap: 1 })
    expect(evaluateGate('review_due', p2, ctx({ osToday: 5, policy: pol })).decision).toBe(
      'deliver',
    )
    expect(canSnooze('review_due', pol)).toBe(false)
  })
  it('no channel is time-sensitive by default', () => {
    for (const id of NOTIFICATION_CHANNEL_IDS) expect(CHANNEL_POLICY[id].timeSensitive).toBe(false)
  })
  it('snooze redelivery is not counted again or capped', () => {
    const r = evaluateGate(
      'review_due',
      base({ dailyCap: 1 }),
      ctx({ osToday: 9, isSnoozeRedelivery: true }),
    )
    expect(r.decision).toBe('deliver')
    expect(r.countsTowardCap).toBe(false)
  })
  it('cap default', () => {
    expect(resolveDailyCap(null, 3)).toBe(3)
    expect(resolveDailyCap(base(), 3)).toBe(8)
  })
  it('summary once per day', () => {
    expect(planCapSummary(1, 'd', null).kind).toBe('create')
    expect(planCapSummary(2, 'd', 'd').kind).toBe('update')
    expect(planCapSummary(0, 'd', null).kind).toBe('none')
  })
})

describe('snooze, feed, links', () => {
  it('tomorrow morning is wall clock across DST', () => {
    const t = snoozeUntil(
      'until_tomorrow_morning',
      new Date('2026-03-07T20:00:00Z'),
      'America/New_York',
    )
    expect(t.toISOString()).toBe('2026-03-08T12:00:00.000Z') // 08:00 EDT after the change
    expect(snoozeUntil('1h', new Date('2026-03-10T12:00:00Z'), 'UTC').toISOString()).toBe(
      '2026-03-10T13:00:00.000Z',
    )
  })
  it('due snoozes', () => {
    const r = [
      {
        logId: 1,
        channel: 'review_due' as const,
        until: '2026-03-10T11:00:00Z',
        redeliveredAt: null,
      },
      {
        logId: 2,
        channel: 'review_due' as const,
        until: '2026-03-10T13:00:00Z',
        redeliveredAt: null,
      },
    ]
    expect(dueSnoozes(r, new Date('2026-03-10T12:00:00Z')).map((x) => x.logId)).toEqual([1])
  })
  it('feed groups by zone day, drops delivered and old rows', () => {
    const e = (at: string, decision: 'deliver' | 'suppress_cap') => ({
      channel: 'review_due' as const,
      title: 't',
      body: '',
      actionUrl: null,
      decision,
      createdAt: at,
    })
    const now = new Date('2026-03-10T12:00:00Z')
    const feed = buildSuppressionFeed(
      [
        e('2026-03-10T01:00:00Z', 'suppress_cap'),
        e('2026-03-10T02:00:00Z', 'deliver'),
        e('2026-01-01T00:00:00Z', 'suppress_cap'),
      ],
      now,
      'America/Los_Angeles',
    )
    expect(feed).toHaveLength(1)
    expect(feed[0]!.dayKey).toBe('2026-03-09')
    expect(sweepableEntries([e('2026-01-01T00:00:00Z', 'deliver')], now)).toHaveLength(1)
  })
  it('dead target falls back', () => {
    expect(buildDeepLink('review_due', 5)).toBe('/review?target=5')
    expect(resolveDeepLink('review_due', 5, () => false).kind).toBe('dead-target')
    expect(resolveDeepLink('review_due', null, () => false).kind).toBe('open')
  })
})

import { en as lane_en_l3_settings } from '../src/i18n/catalogs/lanes/l3-settings'
import { en as lane_en_l3_diagnostics } from '../src/i18n/catalogs/lanes/l3-diagnostics'
import { en as lane_en_l3_shell } from '../src/i18n/catalogs/lanes/l3-shell'
import { en as lane_en_l3_designer } from '../src/i18n/catalogs/lanes/l3-designer'
import { en as lane_en_l3_dash } from '../src/i18n/catalogs/lanes/l3-dash'
import { en as lane_en_l3_permission } from '../src/i18n/catalogs/lanes/l3-permission'
import { en as lane_en_l3_notifications } from '../src/i18n/catalogs/lanes/l3-notifications'
import { en as lane_en_l3_rooms } from '../src/i18n/catalogs/lanes/l3-rooms'
import { en as lane_en_l3_pages_ws } from '../src/i18n/catalogs/lanes/l3-pages-ws'
import { en as lane_en_l3_ambient } from '../src/i18n/catalogs/lanes/l3-ambient'
import { en as lane_en_l3_updates } from '../src/i18n/catalogs/lanes/l3-updates'
import { en as lane_en_l3_focus } from '../src/i18n/catalogs/lanes/l3-focus'
import { ar as lane_ar_l3_settings } from '../src/i18n/catalogs/lanes/l3-settings'
import { ar as lane_ar_l3_diagnostics } from '../src/i18n/catalogs/lanes/l3-diagnostics'
import { ar as lane_ar_l3_shell } from '../src/i18n/catalogs/lanes/l3-shell'
import { ar as lane_ar_l3_designer } from '../src/i18n/catalogs/lanes/l3-designer'
import { ar as lane_ar_l3_dash } from '../src/i18n/catalogs/lanes/l3-dash'
import { ar as lane_ar_l3_permission } from '../src/i18n/catalogs/lanes/l3-permission'
import { ar as lane_ar_l3_notifications } from '../src/i18n/catalogs/lanes/l3-notifications'
import { ar as lane_ar_l3_rooms } from '../src/i18n/catalogs/lanes/l3-rooms'
import { ar as lane_ar_l3_pages_ws } from '../src/i18n/catalogs/lanes/l3-pages-ws'
import { ar as lane_ar_l3_ambient } from '../src/i18n/catalogs/lanes/l3-ambient'
import { ar as lane_ar_l3_updates } from '../src/i18n/catalogs/lanes/l3-updates'
import { ar as lane_ar_l3_focus } from '../src/i18n/catalogs/lanes/l3-focus'

const laneEn = {
  ...lane_en_l3_settings,
  ...lane_en_l3_diagnostics,
  ...lane_en_l3_shell,
  ...lane_en_l3_designer,
  ...lane_en_l3_dash,
  ...lane_en_l3_permission,
  ...lane_en_l3_notifications,
  ...lane_en_l3_rooms,
  ...lane_en_l3_pages_ws,
  ...lane_en_l3_ambient,
  ...lane_en_l3_updates,
  ...lane_en_l3_focus,
}
const laneAr = {
  ...lane_ar_l3_settings,
  ...lane_ar_l3_diagnostics,
  ...lane_ar_l3_shell,
  ...lane_ar_l3_designer,
  ...lane_ar_l3_dash,
  ...lane_ar_l3_permission,
  ...lane_ar_l3_notifications,
  ...lane_ar_l3_rooms,
  ...lane_ar_l3_pages_ws,
  ...lane_ar_l3_ambient,
  ...lane_ar_l3_updates,
  ...lane_ar_l3_focus,
}

describe('transparency rows', () => {
  it('every channel has description, frequency and off consequence in both locales', () => {
    for (const id of NOTIFICATION_CHANNEL_IDS) {
      const p = CHANNEL_POLICY[id]
      for (const k of [p.descriptionKey, p.maxFrequencyKey, p.offConsequenceKey]) {
        expect(laneEn[k], k).toBeTruthy()
        expect(laneAr[k], k).toBeTruthy()
      }
    }
  })
})

describe('evaluateDelivery honors channel hours', () => {
  it('the shipped gate suppresses outside the channel window', async () => {
    const { evaluateDelivery } = await import('../src')
    const p = base({ channelHours: { review_due: { start: '13:00', end: '18:00' } } })
    const noon = new Date(2026, 2, 10, 12, 0)
    const two = new Date(2026, 2, 10, 14, 0)
    expect(evaluateDelivery('review_due', p, { now: noon, deliveredToday: 0 })).toBe(
      'suppress_channel_hours',
    )
    expect(evaluateDelivery('review_due', p, { now: two, deliveredToday: 0 })).toBe('deliver')
  })
})
