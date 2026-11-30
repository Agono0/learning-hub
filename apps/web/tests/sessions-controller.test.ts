/**
 * The sessions screen's presentation rules: which badge a row carries, what "end all others"
 * counts, when a warning shows, and the cap note (PRM-350, PRM-353, PRM-354).
 */
import { describe, expect, it } from 'vitest'
import {
  canEnd,
  capNoteKey,
  endAllCount,
  isEmpty,
  kindKey,
  revokedLine,
  rowBadge,
  rowFields,
  warningKey,
} from '@/lib/sessions-controller'
import type { AuthSessionRow } from '@learning-hub/core/auth/index'

const row = (over: Partial<AuthSessionRow> = {}): AuthSessionRow => ({
  id: 's1',
  actorId: 'a1',
  kind: 'browser',
  deviceLabel: 'Chrome on Windows',
  region: 'Cairo',
  createdAt: '2026-06-28T10:00:00.000Z',
  lastSeenAt: '2026-06-30T11:00:00.000Z',
  absoluteExpiresAt: '2026-07-28T10:00:00.000Z',
  revokedAt: null,
  revokedReason: null,
  persistent: false,
  current: false,
  state: 'active',
  stale: false,
  minutesLeft: null,
  ...over,
})

describe('badges', () => {
  it('says a revoked session is revoked before anything else', () => {
    expect(rowBadge(row({ state: 'revoked', current: true }))).toBe('revoked')
  })

  it('marks the current session, and only the current one', () => {
    expect(rowBadge(row({ current: true }))).toBe('current')
    expect(rowBadge(row())).toBeNull()
  })

  it('calls an expired or quiet session out', () => {
    expect(rowBadge(row({ state: 'expired' }))).toBe('expired')
    expect(rowBadge(row({ stale: true }))).toBe('stale')
  })

  it('names the kind in a translated key', () => {
    expect(kindKey('browser')).toBe('sessions.kind.browser')
    expect(kindKey('mobile')).toBe('sessions.kind.mobile')
  })
})

describe('row facts', () => {
  it('carries the five fields the list shows', () => {
    expect(rowFields(row())).toEqual({
      label: 'Chrome on Windows',
      kind: 'browser',
      region: 'Cairo',
      createdAt: '2026-06-28T10:00:00.000Z',
      lastSeenAt: '2026-06-30T11:00:00.000Z',
    })
  })

  it('keeps a missing region missing rather than inventing one', () => {
    expect(rowFields(row({ region: null })).region).toBeNull()
  })
})

describe('ending sessions', () => {
  it('counts only the active sessions that are not the current one', () => {
    const rows = [
      row({ id: 'cur', current: true }),
      row({ id: 'a' }),
      row({ id: 'b' }),
      row({ id: 'gone', state: 'revoked' }),
      row({ id: 'old', state: 'expired' }),
    ]
    expect(endAllCount(rows, 'cur')).toBe(2)
  })

  it('offers the end action only while a session is active', () => {
    expect(canEnd(row())).toBe(true)
    expect(canEnd(row({ state: 'revoked' }))).toBe(false)
    expect(canEnd(row({ state: 'expired' }))).toBe(false)
  })
})

describe('warnings and notes', () => {
  it('warns with the minutes left inside the window', () => {
    expect(warningKey(row({ minutesLeft: 4 }))).toEqual({ key: 'sessions.warn.minutes', n: 4 })
    expect(warningKey(row())).toBeNull()
  })

  it('notes a capped list and says nothing about a short one', () => {
    expect(capNoteKey(true)).toBe('sessions.capped')
    expect(capNoteKey(false)).toBeNull()
  })

  it('knows an empty list', () => {
    expect(isEmpty([])).toBe(true)
    expect(isEmpty([row()])).toBe(false)
  })
})

describe('why a session ended', () => {
  it('names the workspace a removal ended the session in', () => {
    expect(
      revokedLine(
        row({ state: 'revoked', revokedReason: 'membership_removed', revokedNote: 'Design' }),
      ),
    ).toEqual({ key: 'sessions.revoked.membership', params: { workspace: 'Design' } })
  })

  it('says nothing about a session that is still active', () => {
    expect(revokedLine(row({ state: 'active', revokedReason: null }))).toBeNull()
  })

  it('keeps a plain end plain', () => {
    expect(revokedLine(row({ state: 'revoked', revokedReason: 'ended' }))).toEqual({
      key: 'sessions.revoked.other',
    })
  })
})
