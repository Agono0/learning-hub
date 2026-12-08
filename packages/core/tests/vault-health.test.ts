/**
 * The secrets health check (ENC-1228 to ENC-1231): two equal values form a group, a near match does
 * not, a short, common or patterned value is flagged with a reason, an old item is flagged unless it
 * is fixed by design, the report holds names and no values, and a run can be cancelled. The
 * no-network assertion lives in the web tests, where reading the source is ordinary.
 */
import { describe, expect, it } from 'vitest'
import {
  COMMON_SECRETS,
  DEFAULT_AGE_DAYS,
  HealthCheckCancelled,
  clearedReport,
  failureCount,
  fingerprint,
  isOld,
  isPattern,
  runHealthCheck,
  weakness,
  type HealthItem,
} from '../src/vault/health'

const NOW = Date.parse('2026-06-30T12:00:00.000Z')
const DAY = 86_400_000
const at = (msAgo: number) => new Date(NOW - msAgo).toISOString()

const item = (over: Partial<HealthItem> & { id: string }): HealthItem => ({
  name: `Item ${over.id}`,
  secret: 'a-long-and-odd-value-1',
  changedAt: at(10 * DAY),
  ...over,
})

describe('fingerprints', () => {
  it('matches equal values and separates different ones', () => {
    expect(fingerprint('same-value-here')).toBe(fingerprint('same-value-here'))
    expect(fingerprint('same-value-here')).not.toBe(fingerprint('same-value-ther'))
  })

  it('keeps no value in the report', async () => {
    const report = await runHealthCheck({
      items: [item({ id: 'a', secret: '123456' })],
      nowMs: NOW,
    })
    const text = JSON.stringify(report)
    expect(text).not.toContain('123456')
    expect(report.flags[0]).toMatchObject({ itemId: 'a', reason: 'common' })
  })
})

describe('reused', () => {
  it('groups two items with the same value', async () => {
    const report = await runHealthCheck({
      items: [item({ id: 'a' }), item({ id: 'b' })],
      nowMs: NOW,
    })
    expect(report.groups).toHaveLength(1)
    expect(report.groups[0]!.itemIds.sort()).toEqual(['a', 'b'])
    expect(report.flags.filter((f) => f.reason === 'reused')).toHaveLength(2)
  })

  it('does not group a near match', async () => {
    const report = await runHealthCheck({
      items: [
        item({ id: 'a', secret: 'correct-horse-1' }),
        item({ id: 'b', secret: 'correct-horse-2' }),
      ],
      nowMs: NOW,
    })
    expect(report.groups).toHaveLength(0)
  })

  it('skips a group the person accepted', async () => {
    const items = [item({ id: 'a' }), item({ id: 'b' })]
    const first = await runHealthCheck({ items, nowMs: NOW })
    const second = await runHealthCheck({
      items,
      nowMs: NOW,
      acceptedGroupKeys: [first.groups[0]!.key],
    })
    expect(second.groups).toHaveLength(1)
    expect(second.flags.filter((f) => f.reason === 'reused')).toHaveLength(0)
  })

  it('keys an accepted group by the shared value, not by the line positions it sat on', async () => {
    // Two pastes that both put a reuse group on lines 1 and 3. Accepting the first group must not
    // hide the second, whose shared value is different (#2390).
    const firstPaste = [
      item({ id: 'line-1', secret: 'first-shared-value' }),
      item({ id: 'line-3', secret: 'first-shared-value' }),
    ]
    const first = await runHealthCheck({ items: firstPaste, nowMs: NOW })
    expect(first.flags.filter((f) => f.reason === 'reused')).toHaveLength(2)
    expect(first.groups[0]!.key).not.toContain('first-shared-value')

    const accepted = first.groups.map((g) => g.key)

    const secondPaste = [
      item({ id: 'line-1', secret: 'second-shared-value' }),
      item({ id: 'line-3', secret: 'second-shared-value' }),
    ]
    const second = await runHealthCheck({
      items: secondPaste,
      nowMs: NOW,
      acceptedGroupKeys: accepted,
    })
    expect(second.flags.filter((f) => f.reason === 'reused')).toHaveLength(2)

    // The group the person did accept stays quiet on the next run of the same list.
    const again = await runHealthCheck({
      items: firstPaste,
      nowMs: NOW,
      acceptedGroupKeys: accepted,
    })
    expect(again.flags.filter((f) => f.reason === 'reused')).toHaveLength(0)
  })

  it('counts a shared secret once in the failure count', async () => {
    const report = await runHealthCheck({
      items: [item({ id: 'a' }), item({ id: 'b' }), item({ id: 'c' })],
      nowMs: NOW,
    })
    expect(failureCount(report)).toBe(1)
  })
})

describe('weak', () => {
  it('flags a short value', () => {
    expect(weakness('short')).toBe('short')
  })

  it('flags a common value', () => {
    expect(COMMON_SECRETS).toContain('password123')
    expect(weakness('password123')).toBe('common')
    expect(weakness('PASSWORD123')).toBe('common')
  })

  it('flags a run and a keyboard row', () => {
    expect(isPattern('aaaaaaaaaaaaaa')).toBe(true)
    expect(isPattern('qwertyuiop12')).toBe(true)
    expect(isPattern('tr0ub4dor-and-3')).toBe(false)
    expect(weakness('aaaaaaaaaaaaaa')).toBe('pattern')
  })

  it('leaves a long odd value alone', () => {
    expect(weakness('tr0ub4dor-and-3')).toBeNull()
  })
})

describe('old', () => {
  it('defaults to 365 days', () => {
    expect(DEFAULT_AGE_DAYS).toBe(365)
    expect(isOld(item({ id: 'a', changedAt: at(400 * DAY) }), NOW)).toBe(true)
    expect(isOld(item({ id: 'a', changedAt: at(300 * DAY) }), NOW)).toBe(false)
  })

  it('takes an age set for the item', () => {
    expect(isOld(item({ id: 'a', changedAt: at(100 * DAY), ageDays: 90 }), NOW)).toBe(true)
  })

  it('leaves a fixed secret by design', () => {
    expect(isOld(item({ id: 'a', changedAt: at(900 * DAY), fixedByDesign: true }), NOW)).toBe(false)
  })

  it('flags an old item with no value in the flag', async () => {
    const report = await runHealthCheck({
      items: [item({ id: 'a', secret: 'tr0ub4dor-and-3', changedAt: at(400 * DAY) })],
      nowMs: NOW,
    })
    expect(report.flags).toEqual([{ itemId: 'a', name: 'Item a', reason: 'old' }])
  })
})

describe('the run', () => {
  it('counts what it checked and what it skipped', async () => {
    const report = await runHealthCheck({
      items: [item({ id: 'a' }), item({ id: 'b', secret: '' })],
      nowMs: NOW,
    })
    expect(report.checked).toBe(1)
    expect(report.skipped).toBe(1)
  })

  it('stops when the screen cancels it', async () => {
    const report = await runHealthCheck({
      items: [item({ id: 'a' }), item({ id: 'b' })],
      nowMs: NOW,
      signal: { aborted: true },
    })
    expect(report.cancelled).toBe(true)
    expect(report.flags).toHaveLength(0)
  })

  it('clears everything at lock', () => {
    expect(clearedReport()).toEqual({
      groups: [],
      flags: [],
      checked: 0,
      skipped: 0,
      cancelled: false,
    })
  })

  it('exports the cancel error the screen shows', () => {
    expect(new HealthCheckCancelled().name).toBe('HealthCheckCancelled')
  })
})
