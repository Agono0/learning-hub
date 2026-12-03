import { describe, expect, it } from 'vitest'
import {
  SIGNIN_RETENTION_DAYS,
  compareSignin,
  endingLabel,
  historyNotes,
  memberSeesRow,
  ownerView,
  pageSignins,
  pruneSignins,
  signinRowView,
  type SignInRow,
} from '../src/account/signin-history'

function row(over: Partial<SignInRow> & { id: string; at: string }): SignInRow {
  return {
    memberId: 'm1',
    workspaceIds: ['w1'],
    device: 'iPhone, Safari',
    place: 'Cairo',
    outcome: 'success',
    endedAt: null,
    endKind: 'signed_out',
    ...over,
  }
}

const rows: SignInRow[] = [
  row({ id: 's5', at: '2026-06-05T10:00:00Z' }),
  row({ id: 's4', at: '2026-06-04T10:00:00Z', outcome: 'failed', endKind: 'unrecorded' }),
  row({ id: 's3', at: '2026-06-03T10:00:00Z', endKind: 'revoked_remotely' }),
  row({ id: 's2', at: '2026-06-02T10:00:00Z', endKind: 'expired' }),
  row({ id: 's1', at: '2026-06-01T10:00:00Z', endKind: 'still_live' }),
].sort(compareSignin)

describe('sign-in history (SGH-001 to SGH-003)', () => {
  it('gives every ending its own words, and a failure its own', () => {
    expect(endingLabel('signed_out', '2026-06-05T12:00:00Z')).toContain('Signed out at')
    expect(endingLabel('expired', null)).toBe('Session expired')
    expect(endingLabel('revoked_remotely', null)).toContain('another device')
    expect(endingLabel('still_live', null)).toBe('Still signed in')
    expect(endingLabel('unrecorded', null)).toContain('exact time unrecorded')
    expect(signinRowView(rows[1]!).ending).toBe('Failed attempt')
  })

  it('carries the place as approximate in every row view', () => {
    const view = signinRowView(rows[0]!)
    expect(view.place).toBe('Cairo')
    expect(view.placeNote).toContain('approximate')
    expect(view.placeNote).toContain('never a street address')
  })

  it('pages newest first by keyset and stays stable across pages', () => {
    const first = pageSignins(rows, undefined, 2)
    expect(first.rows.map((r) => r.id)).toEqual(['s5', 's4'])
    expect(first.nextCursor).not.toBeNull()
    const second = pageSignins(rows, first.nextCursor ?? undefined, 2)
    expect(second.rows.map((r) => r.id)).toEqual(['s3', 's2'])
    const third = pageSignins(rows, second.nextCursor ?? undefined, 2)
    expect(third.rows.map((r) => r.id)).toEqual(['s1'])
    expect(third.nextCursor).toBeNull()
    const seen = new Set([...first.rows, ...second.rows, ...third.rows].map((r) => r.id))
    expect(seen.size).toBe(5)
  })

  it('shows a member their own rows only', () => {
    expect(memberSeesRow('m1', rows[0]!)).toBe(true)
    expect(memberSeesRow('m2', rows[0]!)).toBe(false)
  })

  it('gates the owner view, keeps it workspace-scoped and logs the read', () => {
    const denied = ownerView({
      mayReadMemberHistory: false,
      actorWorkspaceId: 'w1',
      subjectMemberId: 'm1',
      rows,
    })
    expect(denied.allowed).toBe(false)

    const allowed = ownerView({
      mayReadMemberHistory: true,
      actorWorkspaceId: 'w1',
      subjectMemberId: 'm1',
      rows: [...rows, row({ id: 's9', at: '2026-06-06T10:00:00Z', workspaceIds: ['w2'] })],
    })
    if (!allowed.allowed) throw new Error(allowed.reason)
    expect(allowed.rows.map((r) => r.id)).toEqual(['s5', 's4', 's3', 's2', 's1'])
    expect(allowed.sameRowsAsMember).toBe(true)
    expect(allowed.audited).toBe(true)
    expect(allowed.notice).toContain('audit log')
  })

  it('prunes on the stated retention and states it on the page', () => {
    const kept = pruneSignins(
      [...rows, row({ id: 'old', at: '2025-06-01T10:00:00Z' })],
      '2026-06-10T00:00:00Z',
    )
    expect(kept.map((r) => r.id)).not.toContain('old')
    const notes = historyNotes()
    expect(notes.retention).toContain(String(SIGNIN_RETENTION_DAYS))
    expect(notes.start).toContain('starts on')
    expect(notes.gaps).toContain('never recorded')
    expect(notes.deletion).toContain('deletes its sign-in history')
  })
})
