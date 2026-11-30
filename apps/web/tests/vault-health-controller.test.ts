/**
 * Health screen helpers (ENC-1228 to ENC-1231): lines are read strictly, a reason has one tone, the
 * summary counts a shared secret once, and a clean report is recognized.
 */
import { describe, expect, it } from 'vitest'
import {
  groupNames,
  isClean,
  parseLines,
  reasonKey,
  reasonTone,
  summary,
} from '../src/lib/vault-health-controller'
import type { HealthReport } from '@learning-hub/core/vault/index'

const report: HealthReport = {
  groups: [{ key: 'a|b', itemIds: ['a', 'b'], names: ['Bank', 'Email'] }],
  flags: [
    { itemId: 'a', name: 'Bank', reason: 'reused', groupKey: 'a|b' },
    { itemId: 'b', name: 'Email', reason: 'reused', groupKey: 'a|b' },
    { itemId: 'c', name: 'Wifi', reason: 'short' },
    { itemId: 'd', name: 'Router', reason: 'old' },
  ],
  checked: 4,
  skipped: 0,
  cancelled: false,
}

describe('lines', () => {
  it('reads a name and a secret', () => {
    expect(parseLines('Bank: hunter2-longer\nEmail: another-value')).toEqual({
      items: [
        { name: 'Bank', secret: 'hunter2-longer' },
        { name: 'Email', secret: 'another-value' },
      ],
      bad: [],
    })
  })

  it('keeps the colon inside the secret', () => {
    expect(parseLines('Bank: a:b:c')).toEqual({
      items: [{ name: 'Bank', secret: 'a:b:c' }],
      bad: [],
    })
  })

  it('names the lines it could not read', () => {
    expect(parseLines('Bank: ok-value\nbroken\n: no-name\n\nWifi: ')).toEqual({
      items: [{ name: 'Bank', secret: 'ok-value' }],
      bad: [2, 3, 5],
    })
  })

  it('reads nothing from an empty box', () => {
    expect(parseLines('   \n\n')).toEqual({ items: [], bad: [] })
  })
})

describe('reasons', () => {
  it('names each reason and picks its tone', () => {
    expect(reasonKey('pattern')).toBe('health.reason.pattern')
    expect(reasonTone('reused')).toBe('danger')
    expect(reasonTone('common')).toBe('danger')
    expect(reasonTone('old')).toBe('warning')
    expect(reasonTone('short')).toBe('neutral')
  })
})

describe('the summary', () => {
  it('counts a shared secret once and splits the rest', () => {
    expect(summary(report)).toEqual({ reused: 1, weak: 1, old: 1 })
  })

  it('counts nothing before a run', () => {
    expect(summary(null)).toEqual({ reused: 0, weak: 0, old: 0 })
  })

  it('writes the names in a group', () => {
    expect(groupNames(report.groups[0]!)).toBe('Bank, Email')
  })

  it('recognizes a clean report', () => {
    expect(isClean({ ...report, flags: [] })).toBe(true)
    expect(isClean(report)).toBe(false)
    expect(isClean(null)).toBe(false)
  })
})
