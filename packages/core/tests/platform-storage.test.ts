import { describe, expect, it } from 'vitest'
import {
  DISK_RESERVE_BYTES,
  LEADER_TIMEOUT_MS,
  PERSIST_AFTER_USES,
  PERSIST_RETRY_MS,
  QUOTA_SHED_RATIO,
  assessQuota,
  quotaShare,
  splitBytes,
  checkVersions,
  decideLeadership,
  detectEviction,
  isStorageFullError,
  nextWriteStep,
  planMigrations,
  preflightWrite,
  privateModeBanner,
  recordRefresh,
  resolveClaims,
  shouldRequestPersistence,
  shouldShowQuotaNotice,
} from '../src/platform-storage'

const GB = 1024 ** 3

describe('quota', () => {
  it('assesses with a safety margin and never guesses from bad numbers', () => {
    expect(assessQuota({ usage: 1 * GB, quota: 10 * GB }).level).toBe('ok')
    expect(assessQuota({ usage: 7.4 * GB, quota: 10 * GB }).level).toBe('shed')
    expect(assessQuota({ usage: 8.7 * GB, quota: 10 * GB }).level).toBe('notice')
    for (const bad of [
      null,
      undefined,
      {},
      { usage: 1 },
      { usage: -1, quota: 5 },
      { usage: 1, quota: 0 },
      { usage: Number.NaN, quota: 5 },
    ]) {
      expect(assessQuota(bad).level).toBe('unknown')
    }
  })

  it('shows the notice only when shedding cannot keep up', () => {
    const a = assessQuota({ usage: 9 * GB, quota: 10 * GB })
    expect(a.level).toBe('notice')
    expect(shouldShowQuotaNotice(a, 3 * GB)).toBe(false)
    expect(shouldShowQuotaNotice(a, 0.1 * GB)).toBe(true)
    expect(shouldShowQuotaNotice(assessQuota({ usage: 1, quota: 10 * GB }), 0)).toBe(false)
  })
})

describe('disk full', () => {
  it('preflights with a reserve and names the shortfall', () => {
    expect(preflightWrite(100, 10 * GB)).toMatchObject({ ok: true, shortfallBytes: 0 })
    const tight = preflightWrite(100 * 1024 * 1024, 100 * 1024 * 1024)
    expect(tight.ok).toBe(false)
    expect(tight.shortfallBytes).toBe(DISK_RESERVE_BYTES)
    expect(preflightWrite(100, null)).toMatchObject({ ok: true, freeBytes: null })
    expect(preflightWrite(Number.NaN, 5)).toMatchObject({ neededBytes: 0 })
  })

  it('recognizes full-storage errors and never loops on them', () => {
    expect(isStorageFullError({ name: 'QuotaExceededError' })).toBe(true)
    expect(isStorageFullError({ code: 'ENOSPC' })).toBe(true)
    expect(isStorageFullError({ code: 'SQLITE_FULL' })).toBe(true)
    expect(isStorageFullError(new Error('database or disk is full'))).toBe(true)
    expect(isStorageFullError(new Error('boom'))).toBe(false)
    expect(isStorageFullError(null)).toBe(false)
    expect(nextWriteStep({ code: 'ENOSPC' }, 0)).toBe('wait_for_user')
    expect(nextWriteStep(new Error('busy'), 0)).toBe('retry')
    expect(nextWriteStep(new Error('busy'), 2)).toBe('give_up')
  })
})

describe('persistence request', () => {
  const day = 24 * 60 * 60 * 1000
  it('waits for meaningful use and respects a denial', () => {
    expect(shouldRequestPersistence({ status: 'not_asked', meaningfulUses: 0 }, 0)).toBe(false)
    expect(
      shouldRequestPersistence({ status: 'not_asked', meaningfulUses: PERSIST_AFTER_USES }, 0),
    ).toBe(true)
    expect(shouldRequestPersistence({ status: 'granted', meaningfulUses: 9 }, 0)).toBe(false)
    expect(shouldRequestPersistence({ status: 'unsupported', meaningfulUses: 9 }, 0)).toBe(false)
    const denied = { status: 'denied' as const, meaningfulUses: 9, deniedAt: 0 }
    expect(shouldRequestPersistence(denied, 5 * day)).toBe(false)
    expect(shouldRequestPersistence(denied, PERSIST_RETRY_MS)).toBe(true)
    expect(shouldRequestPersistence({ status: 'denied', meaningfulUses: 9 }, 99 * day)).toBe(false)
  })
})

describe('private mode banner', () => {
  it('shows with the unavailable features, and a dismissal lasts the session', () => {
    expect(privateModeBanner({ quotaBytes: 100 * 1024 * 1024 }, false)).toMatchObject({
      show: true,
    })
    expect(privateModeBanner({ storageWriteFailed: true }, false).unavailable).toContain('backups')
    expect(privateModeBanner({ quotaBytes: 100 * 1024 * 1024 }, true)).toEqual({
      show: false,
      unavailable: [],
    })
    expect(privateModeBanner({ quotaBytes: 5 * GB }, false).show).toBe(false)
    expect(privateModeBanner({}, false).show).toBe(false)
  })
})

describe('tab leadership', () => {
  it('keeps a live leader, follows it, and takes over a dead one within the bound', () => {
    expect(decideLeadership('a', null, 0)).toMatchObject({ role: 'leader' })
    expect(decideLeadership('b', { tabId: 'a', beatAtMs: 0 }, 1000)).toEqual({
      role: 'follower',
      leaderTabId: 'a',
    })
    expect(decideLeadership('a', { tabId: 'a', beatAtMs: 0 }, 1000)).toMatchObject({
      role: 'leader',
      record: { beatAtMs: 1000 },
    })
    expect(decideLeadership('b', { tabId: 'a', beatAtMs: 0 }, LEADER_TIMEOUT_MS)).toMatchObject({
      role: 'leader',
    })
  })

  it('resolves simultaneous claims to one winner', () => {
    expect(resolveClaims([])).toBeNull()
    expect(
      resolveClaims([
        { tabId: 'b', beatAtMs: 5 },
        { tabId: 'a', beatAtMs: 5 },
      ]),
    ).toBe('a')
    expect(
      resolveClaims([
        { tabId: 'a', beatAtMs: 4 },
        { tabId: 'b', beatAtMs: 5 },
      ]),
    ).toBe('b')
  })
})

describe('versions', () => {
  const expected = { data: 3, shell: 'v9' }
  it('migrates forward, refreshes on a shell mismatch, blocks a downgrade', () => {
    expect(checkVersions(null, expected)).toEqual({ action: 'none' })
    expect(checkVersions({ data: 2, shell: 'v9' }, expected)).toEqual({
      action: 'migrate',
      from: 2,
      to: 3,
    })
    expect(checkVersions({ data: 3, shell: 'v8' }, expected)).toEqual({
      action: 'refresh',
      reason: 'shell_mismatch',
    })
    expect(checkVersions({ data: 4, shell: 'v9' }, expected)).toEqual({
      action: 'downgrade_blocked',
      stored: 4,
      supported: 3,
    })
    expect(checkVersions({ data: 3, shell: 'v9' }, expected)).toEqual({ action: 'none' })
  })

  it('breaks a refresh loop', () => {
    let h: number[] = []
    const first = recordRefresh(h, 0)
    h = first.history
    const second = recordRefresh(h, 1000)
    h = second.history
    expect([first.allowed, second.allowed]).toEqual([true, true])
    expect(recordRefresh(h, 2000).allowed).toBe(false)
    expect(recordRefresh(h, 61_000).allowed).toBe(true)
  })

  it('plans a complete migration chain and refuses a gap', () => {
    const steps = [
      { from: 1, to: 2 },
      { from: 2, to: 3 },
    ]
    expect(planMigrations(1, 3, steps)).toEqual(steps)
    expect(planMigrations(3, 3, steps)).toEqual([])
    expect(planMigrations(1, 4, steps)).toBeNull()
    expect(planMigrations(0, 2, steps)).toBeNull()
  })

  it('detects eviction only after a first launch', () => {
    expect(detectEviction({ hasLaunchedBefore: false, markerPresent: false })).toBe(false)
    expect(detectEviction({ hasLaunchedBefore: true, markerPresent: false })).toBe(true)
    expect(detectEviction({ hasLaunchedBefore: true, markerPresent: true })).toBe(false)
  })
})

describe('quota share for the person-facing warning (OFL-002)', () => {
  const quota = 1.5 * GB
  it('stays quiet at 79% and warns from QUOTA_SHED_RATIO of the shown quota', () => {
    expect(quotaShare({ usage: 0.79 * quota, quota }).warn).toBe(false)
    expect(quotaShare({ usage: QUOTA_SHED_RATIO * quota, quota }).warn).toBe(true)
    expect(quotaShare({ usage: 0.81 * quota, quota }).warn).toBe(true)
    expect(quotaShare({ usage: 0.81 * quota, quota }).share).toBeCloseTo(0.81, 5)
  })
  it('gives no share and no warning from numbers it cannot trust', () => {
    for (const bad of [
      null,
      undefined,
      {},
      { usage: 5 },
      { usage: -1, quota },
      { usage: 1, quota: 0 },
    ]) {
      expect(quotaShare(bad)).toEqual({
        share: null,
        warn: false,
        usageBytes: null,
        quotaBytes: null,
      })
    }
  })
  it('splits bytes into a number and a unit with one decimal', () => {
    expect(splitBytes(0.79 * quota)).toEqual({ value: 1.2, unit: 'GB' })
    expect(splitBytes(quota)).toEqual({ value: 1.5, unit: 'GB' })
    expect(splitBytes(512)).toEqual({ value: 512, unit: 'B' })
    expect(splitBytes(-4)).toEqual({ value: 0, unit: 'B' })
  })
})
