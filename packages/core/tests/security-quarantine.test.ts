/**
 * Upload quarantine (PRM-590 to PRM-593): the four states, the recorded transitions, the serve
 * rule with no bypass, what the uploader may still do, and the queue health check.
 */
import { describe, expect, it } from 'vitest'
import {
  SCAN_STUCK_MINUTES,
  applyScanResult,
  canServe,
  canTransition,
  newFileScan,
  pendingTooLong,
  queueHealth,
  serveDeniedKey,
  uploaderActions,
  visibleToOthers,
} from '../src/security/quarantine'

const NOW = Date.parse('2026-06-30T12:00:00.000Z')
const MIN = 60_000
const at = (msAgo: number) => new Date(NOW - msAgo).toISOString()

const scan = () => newFileScan({ fileId: 'f1', queuedAt: at(10 * MIN), actor: 'u1' })

describe('a new file', () => {
  it('starts pending with the queue time recorded', () => {
    const s = scan()
    expect(s.state).toBe('pending')
    expect(s.transitions).toHaveLength(1)
    expect(s.transitions[0]).toMatchObject({ state: 'pending', at: at(10 * MIN) })
  })

  it('is served to nobody while pending, uploader included', () => {
    const s = scan()
    expect(canServe(s)).toBe(false)
    expect(serveDeniedKey(s)).toBe('quarantine.denied.pending')
    expect(visibleToOthers(s)).toBe(false)
    expect(uploaderActions(s)).toMatchObject({ canDownload: false, canShare: false })
  })

  it('can still be deleted while pending, and only deleted', () => {
    expect(uploaderActions(scan())).toEqual({
      canDelete: true,
      canRename: false,
      canMove: false,
      canShare: false,
      canDownload: false,
    })
  })
})

describe('transitions', () => {
  it('moves pending to any terminal state and records when and why', () => {
    for (const state of ['clean', 'blocked', 'unscannable'] as const) {
      const out = applyScanResult(scan(), {
        state,
        at: at(MIN),
        reason: 'scan said so',
        actor: 'scanner',
      })
      expect(out.ok).toBe(true)
      if (!out.ok) continue
      expect(out.scan.state).toBe(state)
      expect(out.scan.transitions).toHaveLength(2)
      expect(out.scan.transitions[1]).toMatchObject({ state, at: at(MIN), actor: 'scanner' })
    }
  })

  it('never moves a finished file again, so a late result cannot flip it', () => {
    const blocked = applyScanResult(scan(), { state: 'blocked', at: at(5 * MIN) })
    expect(blocked.ok).toBe(true)
    if (!blocked.ok) return
    const late = applyScanResult(blocked.scan, { state: 'clean', at: at(MIN) })
    expect(late).toEqual({ ok: false, reason: 'already_finished' })
  })

  it('refuses a move back to pending and an unknown time', () => {
    expect(canTransition('pending', 'pending')).toBe(false)
    expect(canTransition('clean', 'blocked')).toBe(false)
    expect(applyScanResult(scan(), { state: 'clean', at: 'not a time' })).toEqual({
      ok: false,
      reason: 'bad_time',
    })
  })
})

describe('serving', () => {
  it('serves a clean file and shows it to other people', () => {
    const out = applyScanResult(scan(), { state: 'clean', at: at(MIN) })
    if (!out.ok) throw new Error('expected a transition')
    expect(canServe(out.scan)).toBe(true)
    expect(serveDeniedKey(out.scan)).toBeNull()
    expect(visibleToOthers(out.scan)).toBe(true)
    expect(uploaderActions(out.scan)).toMatchObject({ canRename: true, canDownload: true })
  })

  it('keeps a blocked or unscannable file held, with its own reason', () => {
    const blocked = applyScanResult(scan(), { state: 'blocked', at: at(MIN) })
    const unscannable = applyScanResult(scan(), { state: 'unscannable', at: at(MIN) })
    if (!blocked.ok || !unscannable.ok) throw new Error('expected transitions')
    expect(serveDeniedKey(blocked.scan)).toBe('quarantine.denied.blocked')
    expect(serveDeniedKey(unscannable.scan)).toBe('quarantine.denied.unscannable')
    expect(canServe(blocked.scan)).toBe(false)
  })
})

describe('queue health', () => {
  it('flags a scan that never reported', () => {
    const fresh = newFileScan({ fileId: 'a', queuedAt: at(2 * MIN) })
    const stuck = newFileScan({ fileId: 'b', queuedAt: at((SCAN_STUCK_MINUTES + 5) * MIN) })
    expect(pendingTooLong(stuck, NOW)).toBe(true)
    expect(pendingTooLong(fresh, NOW)).toBe(false)
    const health = queueHealth([fresh, stuck], NOW)
    expect(health).toMatchObject({ pending: 2, stuck: 1, unhealthy: true })
  })

  it('counts each outcome and stays healthy when nothing is waiting', () => {
    const clean = applyScanResult(newFileScan({ fileId: 'c', queuedAt: at(MIN) }), {
      state: 'clean',
      at: at(MIN),
    })
    if (!clean.ok) throw new Error('expected a transition')
    expect(queueHealth([clean.scan], NOW)).toEqual({
      pending: 0,
      stuck: 0,
      blocked: 0,
      unscannable: 0,
      clean: 1,
      unhealthy: false,
    })
  })
})
