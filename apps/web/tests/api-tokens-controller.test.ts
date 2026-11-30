/**
 * Token screen helpers (PRM-125, PRM-126): one tone per state, the expiry and last-used lines, the
 * capability checklist grouped by area, and a token that is no longer manageable once it ended.
 */
import { describe, expect, it } from 'vitest'
import {
  EXPIRY_CHOICES,
  canManage,
  capabilityGroups,
  expiryLine,
  lastUsedLine,
  overlapRunning,
  stateKey,
  stateTone,
} from '../src/lib/api-tokens-controller'

const NOW = Date.parse('2026-06-30T12:00:00.000Z')
const MIN = 60_000
const at = (msAgo: number) => new Date(NOW - msAgo).toISOString()

describe('states', () => {
  it('names each state and picks its tone', () => {
    expect(stateKey('overlapping')).toBe('tokens.state.overlapping')
    expect(stateTone('active')).toBe('success')
    expect(stateTone('unused')).toBe('warning')
    expect(stateTone('expired')).toBe('danger')
  })

  it('stops offering rotate and revoke once the token ended', () => {
    expect(canManage('active')).toBe(true)
    expect(canManage('unused')).toBe(true)
    expect(canManage('revoked')).toBe(false)
    expect(canManage('expired')).toBe(false)
  })
})

describe('lines', () => {
  it('says how many days are left', () => {
    expect(expiryLine(12)).toEqual({ key: 'tokens.expiry.days', n: 12 })
    expect(expiryLine(0)).toEqual({ key: 'tokens.expiry.today', n: 0 })
  })

  it('says when it was last used in plain words', () => {
    expect(lastUsedLine(null, NOW)).toEqual({ key: 'tokens.used.never' })
    expect(lastUsedLine(at(5 * MIN), NOW)).toEqual({ key: 'tokens.used.minutes', n: 5 })
    expect(lastUsedLine(at(3 * 60 * MIN), NOW)).toEqual({ key: 'tokens.used.hours', n: 3 })
    expect(lastUsedLine(at(5 * 24 * 60 * MIN), NOW)).toEqual({ key: 'tokens.used.days', n: 5 })
  })

  it('says whether an overlap is still running', () => {
    expect(overlapRunning(at(-60 * MIN), NOW)).toBe(true)
    expect(overlapRunning(at(60 * MIN), NOW)).toBe(false)
    expect(overlapRunning(null, NOW)).toBe(false)
  })
})

describe('capabilities', () => {
  it('groups them by area, sorted', () => {
    expect(capabilityGroups(['content.read', 'sharing.invite', 'content.edit'])).toEqual([
      { area: 'content', ids: ['content.edit', 'content.read'] },
      { area: 'sharing', ids: ['sharing.invite'] },
    ])
  })

  it('offers four expiry choices ending at a year', () => {
    expect(EXPIRY_CHOICES).toEqual([7, 30, 90, 365])
  })
})
