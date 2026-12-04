import { describe, expect, it } from 'vitest'
import {
  readWorkspaceRules,
  type RuleMemberInput,
  type WorkspaceRulesInput,
} from '../src/workspace/rules'

const NOW = Date.UTC(2026, 11, 4)
const member = (id: string, over: Partial<RuleMemberInput> = {}): RuleMemberInput => ({
  id,
  displayName: id,
  email: `${id}@x.test`,
  role: 'member',
  state: 'active',
  joinedAtMs: NOW - 86_400_000,
  lastActiveDay: '2026-12-04',
  ...over,
})
const base = (over: Partial<WorkspaceRulesInput> = {}): WorkspaceRulesInput => ({
  nowMs: NOW,
  today: '2026-12-04',
  viewer: { memberId: 'owner', role: 'owner' },
  members: [member('owner'), member('a', { lastActiveDay: '2026-11-20' })],
  suspension: null,
  hold: null,
  deletion: null,
  publicSurfaces: ['site', 'form'],
  terms: null,
  acceptances: [],
  ...over,
})

describe('readWorkspaceRules', () => {
  it('an active workspace accepts work, serves its surfaces and has no banner', () => {
    const r = readWorkspaceRules(base())
    expect(r.state.acceptsHostedWork).toBe(true)
    expect(r.state.banner.state).toBe('active')
    expect(r.state.notice).toBeNull()
    expect(r.deletion.publicSurfaces.map((s) => s.state)).toEqual(['serving', 'serving'])
    expect(r.deletion.publicAnswer).toBeNull()
  })

  it('a suspended workspace refuses new hosted work and keeps every read and export', () => {
    const r = readWorkspaceRules(
      base({ suspension: { reason: 'billing-failure', sinceMs: NOW, endsAtMs: null } }),
    )
    expect(r.state.acceptsHostedWork).toBe(false)
    expect(r.state.readsAndExportsWork).toBe(true)
    expect(r.state.deletionMayStart).toBe(false)
    expect(r.state.banner.stillWorks).toContain('exporting your own data')
  })

  it('a legal hold pauses retention and refuses a member delete without naming the authority', () => {
    const r = readWorkspaceRules(
      base({ hold: { authorityRef: 'case-77', endsAtMs: null, openEnded: true, sinceMs: NOW } }),
    )
    expect(r.state.retentionPaused).toBe(true)
    expect(r.state.memberDeleteRefusal).toBeTruthy()
    expect(JSON.stringify(r)).not.toContain('case-77')
  })

  it('a scheduled delete answers every public surface with the same not-found', () => {
    const r = readWorkspaceRules(
      base({
        deletion: { scheduledForMs: NOW + 7 * 86_400_000, restoreUntilMs: NOW + 7 * 86_400_000 },
      }),
    )
    expect(r.deletion.publicSurfaces.every((s) => s.state === 'not-found')).toBe(true)
    expect(r.deletion.publicAnswer).toEqual({ status: 404, body: 'Not found.' })
    expect(r.deletion.notice).toContain('being deleted')
  })

  it('a member row carries admin fields only and a peer never sees another member activity', () => {
    const r = readWorkspaceRules(
      base({ viewer: { memberId: 'a', role: 'self' }, members: [member('owner'), member('a')] }),
    )
    expect(r.members.leakedFields).toEqual([])
    expect(Object.keys(r.members.rows[0]!.fields)).not.toContain('lastActiveDay')
    expect(r.members.rows[0]!.activity).toBeNull()
    expect(r.members.rows[1]!.activity?.label).toBe('Today')
  })

  it('the owner sees the coarse marker, never a finer one', () => {
    const r = readWorkspaceRules(base())
    expect(r.members.rows[1]!.activity?.step).toBe('week')
    expect(r.members.rows[1]!.activity?.label).toBe('2 weeks ago')
  })

  it('terms: no terms means no gate and no pending members; a new version leaves members pending', () => {
    expect(readWorkspaceRules(base()).terms.pendingMemberIds).toEqual([])
    const terms = { version: 2, text: 't', setBy: 'owner', setAt: '2026-12-01T00:00:00Z' }
    const r = readWorkspaceRules(
      base({
        terms,
        acceptances: [
          { memberId: 'owner', version: 2, acceptedAt: 'x', timezone: 'UTC', invitationId: 'i1' },
          { memberId: 'a', version: 1, acceptedAt: 'x', timezone: 'UTC', invitationId: 'i0' },
        ],
      }),
    )
    expect(r.terms.pendingMemberIds).toEqual(['a'])
    expect(r.terms.acceptedCurrent).toBe(1)
  })
})
