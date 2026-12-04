import { describe, expect, it } from 'vitest'

import {
  ALWAYS_EXCLUDED,
  FORBIDDEN_VIEWER_KEYS,
  createShare,
  deletionSummary,
  describeScope,
  dropTombstonesForPlan,
  hashShareToken,
  listSharesForPlan,
  newShareToken,
  ownerFacts,
  recordCopy,
  rescopeShare,
  withdrawForGroup,
  withdrawForOwner,
  withdrawForPlan,
  withdrawShare,
  type PlanShare,
} from '../src/share/plan-share'
import {
  INVITE_TTL_MS,
  acceptInvite,
  createInvite,
  effectiveState,
  inviteGrant,
  normalizeHandle,
  revokeInvite,
  revokeInvitesForShares,
  rescopeInvite,
  type PlanInvite,
} from '../src/share/plan-invite'
import {
  PAYLOAD_KEYS,
  buildSharedPayload,
  copySharedPlan,
  daysUntil,
  resolveShareRequest,
  viewerEditOutcome,
  type PlanSnapshot,
} from '../src/share/plan-view'

const bytes = (n: number) => Uint8Array.from({ length: 24 }, (_, i) => (i * 7 + n) % 256)
const T0 = 1_000_000

function mk(over: Partial<Parameters<typeof createShare>[1]> = {}, shares: PlanShare[] = []) {
  const r = createShare(shares, {
    id: 's1',
    planId: 'p1',
    planOwnerId: 'owner',
    actorId: 'owner',
    visibility: 'link',
    token: newShareToken(bytes(1)),
    now: T0,
    ...over,
  })
  if (!r.ok) throw new Error(r.refusal)
  return r
}

const snap: PlanSnapshot = {
  planId: 'p1',
  publishedAt: T0 - 500,
  title: 'Finals',
  courseName: 'Biology',
  examDate: '2027-01-20',
  blocks: [
    { title: 'Cells', dailyTarget: 12 },
    { title: 'Genetics', dailyTarget: 8 },
  ],
  completion: { done: 3, total: 10 },
  coverage: { covered: 6, total: 8 },
  noteText: 'SECRET NOTE',
  cardContents: ['front', 'back'],
  answerHistory: [1, 0, 1],
  lapseCounts: { a: 2 },
  deviceIds: ['dev-1'],
  otherPlans: ['p2'],
}

describe('PLN-230 creating a share', () => {
  it('is private until created, and default scope hides the date, targets and copy', () => {
    const r = mk()
    expect(r.share.visibility).toBe('link')
    expect(r.share.scope).toEqual({
      mode: 'plan',
      includeExamDate: false,
      includeTargets: false,
      allowCopy: false,
    })
    expect(r.share.revokedAt).toBeNull()
  })
  it('the token is random, long, and not derived from the plan id', () => {
    const a = newShareToken(bytes(1))
    const b = newShareToken(bytes(2))
    expect(a).toHaveLength(32)
    expect(a).not.toBe(b)
    expect(a).not.toContain('p1')
    expect(mk({ planId: 'p9' }).share.tokenHash).toBe(mk({ planId: 'p1' }).share.tokenHash)
  })
  it('stores only the hash and no user id appears in the token', () => {
    const token = newShareToken(bytes(3))
    const r = mk({ token })
    expect(JSON.stringify(r.share)).not.toContain(token)
    expect(r.share.tokenHash).toBe(hashShareToken(token))
    expect(token).not.toContain('owner')
  })
  it('refuses a non-owner and a short token', () => {
    expect(
      createShare([], {
        id: 's',
        planId: 'p',
        planOwnerId: 'o',
        actorId: 'x',
        visibility: 'link',
        token: newShareToken(bytes(1)),
        now: 1,
      }),
    ).toEqual({ ok: false, refusal: 'not-owner' })
    expect(
      createShare([], {
        id: 's',
        planId: 'p',
        planOwnerId: 'o',
        actorId: 'o',
        visibility: 'link',
        token: 'short',
        now: 1,
      }),
    ).toEqual({ ok: false, refusal: 'bad-token' })
  })
  it('lists included and excluded fields before any link exists', () => {
    const d = describeScope({
      mode: 'plan',
      includeExamDate: false,
      includeTargets: false,
      allowCopy: false,
    })
    expect(d.included).toContain('blockTitles')
    expect(d.included).not.toContain('examDate')
    for (const k of ALWAYS_EXCLUDED) expect(d.excluded).toContain(k)
    expect(d.excluded).toContain('examDate')
    expect(d.excluded).toContain('dayTargets')
  })
})

describe('PLN-234 withdrawal and tombstone', () => {
  it('keeps the row, reserves the token hash, and never reactivates', () => {
    const token = newShareToken(bytes(4))
    const r = mk({ token })
    const w = withdrawShare(r.shares, 's1', 'owner', T0 + 5)
    if (!w.ok) throw new Error('x')
    expect(w.shares).toHaveLength(1)
    expect(w.share.revokedAt).toBe(T0 + 5)
    const again = createShare(w.shares, {
      id: 's2',
      planId: 'p1',
      planOwnerId: 'owner',
      actorId: 'owner',
      visibility: 'link',
      token,
      now: T0 + 9,
    })
    expect(again).toEqual({ ok: false, refusal: 'token-reserved' })
    const rescope = rescopeShare(w.shares, 's1', 'owner', { mode: 'countdown' }, T0 + 9)
    expect(rescope.ok).toBe(false)
  })
  it('a second withdrawal keeps the first time', () => {
    const r = mk()
    const w1 = withdrawShare(r.shares, 's1', 'owner', 10)
    if (!w1.ok) throw new Error('x')
    const w2 = withdrawShare(w1.shares, 's1', 'owner', 99)
    if (!w2.ok) throw new Error('x')
    expect(w2.share.revokedAt).toBe(10)
    expect(w2.changed).toBe(false)
  })
  it('only the owner may withdraw', () => {
    expect(withdrawShare(mk().shares, 's1', 'other', 1)).toEqual({
      ok: false,
      refusal: 'not-owner',
    })
    expect(withdrawShare(mk().shares, 'zz', 'owner', 1)).toEqual({
      ok: false,
      refusal: 'not-found',
    })
  })
  it('lists active shares before withdrawn ones, newest first', () => {
    let shares = mk({ id: 'a', token: newShareToken(bytes(1)), now: 1 }).shares
    shares = mk({ id: 'b', token: newShareToken(bytes(2)), now: 2 }, shares).shares
    shares = mk({ id: 'c', token: newShareToken(bytes(3)), now: 3 }, shares).shares
    const w = withdrawShare(shares, 'c', 'owner', 4)
    if (!w.ok) throw new Error('x')
    expect(listSharesForPlan(w.shares, 'p1').map((s) => s.id)).toEqual(['b', 'a', 'c'])
  })
  it('tombstones go only with the plan', () => {
    const r = mk()
    const dead = withdrawForPlan(r.shares, 'p1', 5)
    expect(dead.shares[0]!.revokedAt).toBe(5)
    expect(dropTombstonesForPlan(dead.shares, 'p2')).toHaveLength(1)
    expect(dropTombstonesForPlan(dead.shares, 'p1')).toHaveLength(0)
  })
})

describe('PLN-233 group shares', () => {
  it('needs current membership', () => {
    expect(
      createShare([], {
        id: 's',
        planId: 'p',
        planOwnerId: 'o',
        actorId: 'o',
        visibility: 'link',
        groupId: 'g',
        actorIsGroupMember: false,
        token: newShareToken(bytes(1)),
        now: 1,
      }),
    ).toEqual({ ok: false, refusal: 'not-group-member' })
    expect(mk({ groupId: 'g', actorIsGroupMember: true }).share.groupId).toBe('g')
  })
  it('a member sees it, a removed member gets not-found on the next request', () => {
    const token = newShareToken(bytes(5))
    const { shares } = mk({ groupId: 'g', actorIsGroupMember: true, token })
    const ask = (member: boolean) =>
      resolveShareRequest(shares, [], {
        token,
        now: 2,
        signedInHandle: 'm',
        isGroupMember: () => member,
      })
    expect(ask(true).found).toBe(true)
    expect(ask(false)).toEqual({ found: false })
  })
  it('include flags live on each share, so two groups can differ', () => {
    let shares = mk({
      id: 'g1',
      groupId: 'g1',
      actorIsGroupMember: true,
      token: newShareToken(bytes(1)),
      scope: { includeExamDate: true },
    }).shares
    shares = mk(
      { id: 'g2', groupId: 'g2', actorIsGroupMember: true, token: newShareToken(bytes(2)) },
      shares,
    ).shares
    expect(shares[0]!.scope.includeExamDate).toBe(true)
    expect(shares[1]!.scope.includeExamDate).toBe(false)
  })
  it('group deletion withdraws only that group', () => {
    let shares = mk({
      id: 'g1',
      groupId: 'g1',
      actorIsGroupMember: true,
      token: newShareToken(bytes(1)),
    }).shares
    shares = mk(
      { id: 'g2', groupId: 'g2', actorIsGroupMember: true, token: newShareToken(bytes(2)) },
      shares,
    ).shares
    const out = withdrawForGroup(shares, 'g1', 9)
    expect(out.revoked.map((s) => s.id)).toEqual(['g1'])
    expect(out.revoked[0]!.revokedReason).toBe('group_deleted')
    expect(out.shares[1]!.revokedAt).toBeNull()
  })
})

describe('PLN-231 invites', () => {
  const inv = () => mk({ visibility: 'invite' })
  it('only an invite share takes invites, and the owner must confirm the resolved name', () => {
    const link = mk()
    expect(
      createInvite(link.share, [], {
        id: 'i',
        actorId: 'owner',
        handle: '@sam',
        confirmedResolvedName: true,
        now: 1,
      }),
    ).toEqual({ ok: false, refusal: 'share-not-invite' })
    const r = inv()
    expect(
      createInvite(r.share, [], {
        id: 'i',
        actorId: 'owner',
        handle: '@sam',
        confirmedResolvedName: false,
        now: 1,
      }),
    ).toEqual({ ok: false, refusal: 'name-not-confirmed' })
    expect(
      createInvite(r.share, [], {
        id: 'i',
        actorId: 'owner',
        handle: '  ',
        confirmedResolvedName: true,
        now: 1,
      }),
    ).toEqual({ ok: false, refusal: 'empty-handle' })
    expect(
      createInvite(r.share, [], {
        id: 'i',
        actorId: 'x',
        handle: '@sam',
        confirmedResolvedName: true,
        now: 1,
      }),
    ).toEqual({ ok: false, refusal: 'not-owner' })
  })
  it('stores the handle as typed and expires after seven days on a fake clock', () => {
    const r = inv()
    const c = createInvite(r.share, [], {
      id: 'i',
      actorId: 'owner',
      handle: ' @Sam ',
      confirmedResolvedName: true,
      now: T0,
    })
    if (!c.ok) throw new Error('x')
    expect(c.invite.recipientHandle).toBe('@Sam')
    expect(c.invite.expiresAt - T0).toBe(INVITE_TTL_MS)
    expect(effectiveState(c.invite, T0 + INVITE_TTL_MS - 1)).toBe('pending')
    expect(effectiveState(c.invite, T0 + INVITE_TTL_MS)).toBe('expired')
    expect(acceptInvite(r.share, c.invites, 'i', 'sam', T0 + INVITE_TTL_MS)).toEqual({
      ok: false,
      refusal: 'not-pending',
    })
  })
  it('a mismatched or signed-out account cannot accept', () => {
    const r = inv()
    const c = createInvite(r.share, [], {
      id: 'i',
      actorId: 'owner',
      handle: '@sam',
      confirmedResolvedName: true,
      now: T0,
    })
    if (!c.ok) throw new Error('x')
    expect(acceptInvite(r.share, c.invites, 'i', 'eve', T0 + 1)).toEqual({
      ok: false,
      refusal: 'wrong-account',
    })
    expect(acceptInvite(r.share, c.invites, 'i', null, T0 + 1)).toEqual({
      ok: false,
      refusal: 'not-signed-in',
    })
    const ok = acceptInvite(r.share, c.invites, 'i', 'SAM', T0 + 1)
    if (!ok.ok) throw new Error('x')
    expect(ok.invite.acceptedBy).toBe('@sam')
    expect(ok.invite.acceptedAt).toBe(T0 + 1)
  })
  it('a pending invite grants nothing; an accepted one does; the link alone never does', () => {
    const token = newShareToken(bytes(6))
    const r = mk({ visibility: 'invite', token })
    const c = createInvite(r.share, [], {
      id: 'i',
      actorId: 'owner',
      handle: 'sam',
      confirmedResolvedName: true,
      now: T0,
    })
    if (!c.ok) throw new Error('x')
    const ask = (invites: PlanInvite[], who: string | null) =>
      resolveShareRequest(r.shares, invites, {
        token,
        now: T0 + 2,
        signedInHandle: who,
        isGroupMember: () => false,
      })
    expect(ask(c.invites, 'sam')).toEqual({ found: false })
    expect(ask(c.invites, null)).toEqual({ found: false })
    const a = acceptInvite(r.share, c.invites, 'i', 'sam', T0 + 1)
    if (!a.ok) throw new Error('x')
    expect(ask(a.invites, 'sam').found).toBe(true)
    expect(ask(a.invites, 'eve')).toEqual({ found: false })
    expect(ask(a.invites, null)).toEqual({ found: false })
  })
  it('revoking one invite leaves the others working', () => {
    const r = inv()
    let invites: PlanInvite[] = []
    for (const [id, h] of [
      ['i1', 'sam'],
      ['i2', 'lee'],
    ] as const) {
      const c = createInvite(r.share, invites, {
        id,
        actorId: 'owner',
        handle: h,
        confirmedResolvedName: true,
        now: T0,
      })
      if (!c.ok) throw new Error('x')
      invites = c.invites
      const a = acceptInvite(r.share, invites, id, h, T0 + 1)
      if (!a.ok) throw new Error('x')
      invites = a.invites
    }
    const rv = revokeInvite(r.share, invites, 'i1', 'owner')
    if (!rv.ok) throw new Error('x')
    expect(inviteGrant(r.share, rv.invites, 'sam').granted).toBe(false)
    expect(inviteGrant(r.share, rv.invites, 'lee').granted).toBe(true)
    expect(revokeInvite(r.share, invites, 'i1', 'eve')).toEqual({ ok: false, refusal: 'not-owner' })
  })
  it('re-scoping an accepted invite changes what the viewer gets on the next request', () => {
    const token = newShareToken(bytes(7))
    const r = mk({ visibility: 'invite', token, scope: { includeExamDate: true } })
    const c = createInvite(r.share, [], {
      id: 'i',
      actorId: 'owner',
      handle: 'sam',
      confirmedResolvedName: true,
      now: T0,
    })
    if (!c.ok) throw new Error('x')
    const a = acceptInvite(r.share, c.invites, 'i', 'sam', T0 + 1)
    if (!a.ok) throw new Error('x')
    const rs = rescopeInvite(r.share, a.invites, 'i', 'owner', 'countdown')
    if (!rs.ok) throw new Error('x')
    const look = resolveShareRequest(r.shares, rs.invites, {
      token,
      now: T0 + 2,
      signedInHandle: 'sam',
      isGroupMember: () => false,
    })
    if (!look.found) throw new Error('x')
    expect(look.mode).toBe('countdown')
    expect(buildSharedPayload(look.share, snap, '2027-01-10', look.mode).blocks).toBeUndefined()
  })
  it('plan deletion revokes the share and every invite in one pass', () => {
    const r = inv()
    const c = createInvite(r.share, [], {
      id: 'i',
      actorId: 'owner',
      handle: 'sam',
      confirmedResolvedName: true,
      now: T0,
    })
    if (!c.ok) throw new Error('x')
    const dead = withdrawForPlan(r.shares, 'p1', 5)
    const invites = revokeInvitesForShares(c.invites, new Set(dead.revoked.map((s) => s.id)))
    expect(invites[0]!.state).toBe('revoked')
    expect(acceptInvite(dead.shares[0]!, invites, 'i', 'sam', 6)).toEqual({
      ok: false,
      refusal: 'not-found',
    })
  })
  it('handles compare without case, @ or spaces', () => {
    expect(normalizeHandle('  @@Sam ')).toBe('sam')
  })
})

describe('PLN-232 the viewer payload', () => {
  const link = () => mk().share
  it('carries no note text, card content, answer history, lapse counts, device ids or other plans', () => {
    for (const mode of ['plan', 'countdown'] as const) {
      const p = buildSharedPayload(
        {
          ...link(),
          scope: { mode, includeExamDate: true, includeTargets: true, allowCopy: true },
        },
        snap,
        '2027-01-10',
      )
      const text = JSON.stringify({ ...p, excluded: [] })
      for (const leak of [
        'SECRET NOTE',
        'front',
        'answerHistory',
        'lapse',
        'dev-1',
        'p2',
        'noteText',
        'cardContents',
      ]) {
        expect(text).not.toContain(leak)
      }
      for (const k of Object.keys(p)) expect(PAYLOAD_KEYS).toContain(k)
    }
  })
  it('exam date and targets are absent unless included', () => {
    const off = buildSharedPayload(link(), snap, '2027-01-10')
    expect(off.examDate).toBeUndefined()
    expect(off.daysRemaining).toBeUndefined()
    expect(off.blocks!.every((b) => b.dailyTarget === undefined)).toBe(true)
    const on = buildSharedPayload(
      { ...link(), scope: { ...link().scope, includeExamDate: true, includeTargets: true } },
      snap,
      '2027-01-10',
    )
    expect(on.examDate).toBe('2027-01-20')
    expect(on.daysRemaining).toBe(10)
    expect(on.blocks![0]!.dailyTarget).toBe(12)
  })
  it('shows the publish time from the snapshot, not later edits', () => {
    expect(buildSharedPayload(link(), snap, '2027-01-10').publishedAt).toBe(T0 - 500)
  })
  it('says anyone with the link on a plain link share only', () => {
    expect(buildSharedPayload(link(), snap, '2027-01-10').notes).toContain('anyoneWithLink')
    const inv = mk({ visibility: 'invite' }).share
    expect(buildSharedPayload(inv, snap, '2027-01-10').notes).not.toContain('anyoneWithLink')
  })
  it('marks a single block with no target as minimal', () => {
    const one = { ...snap, blocks: [{ title: 'Only', dailyTarget: null }] }
    expect(buildSharedPayload(link(), one, '2027-01-10').minimal).toBe(true)
    expect(buildSharedPayload(link(), snap, '2027-01-10').minimal).toBe(false)
  })
  it('copy is off by default and an enabled copy is an unlinked plan with a new id', () => {
    expect(copySharedPlan(link(), snap, 'viewer', 'np', '2027-01-10')).toEqual({
      ok: false,
      refusal: 'copy-off',
    })
    const share = { ...link(), scope: { ...link().scope, allowCopy: true } }
    const c = copySharedPlan(share, snap, 'viewer', 'np', '2027-01-10')
    if (!c.ok) throw new Error('x')
    expect(c.plan.id).toBe('np')
    expect(c.plan.id).not.toBe(share.planId)
    expect(c.plan.ownerId).toBe('viewer')
    expect(JSON.stringify(c.plan)).not.toContain(share.id)
    expect(JSON.stringify(c.plan)).not.toContain('SECRET')
    expect(c.plan.examDate).toBeNull()
  })
  it('a viewer edit is a read-only state, not an error', () => {
    expect(viewerEditOutcome()).toEqual({ kind: 'read-only' })
  })
})

describe('PLN-235 countdown', () => {
  const cd = (o: Partial<PlanShare['scope']> = {}) => ({
    ...mk().share,
    scope: {
      mode: 'countdown' as const,
      includeExamDate: true,
      includeTargets: false,
      allowCopy: false,
      ...o,
    },
  })
  it('has no block titles or targets and states the denominator', () => {
    const p = buildSharedPayload(cd(), snap, '2027-01-10')
    expect(p.blocks).toBeUndefined()
    expect(p.title).toBeUndefined()
    expect(p.coverage).toEqual({ percent: 75, covered: 6, total: 8 })
    expect(p.notes).toContain('coverageNotPrediction')
    expect(p.daysRemaining).toBe(10)
  })
  it('says no coverage data for zero published units rather than 0 percent', () => {
    expect(
      buildSharedPayload(cd(), { ...snap, coverage: { covered: 0, total: 0 } }, '2027-01-10')
        .coverage,
    ).toEqual({ percent: null, reason: 'no-coverage-data' })
  })
  it('leaves days remaining out when the date is excluded, since they give it away', () => {
    const p = buildSharedPayload(cd({ includeExamDate: false }), snap, '2027-01-10')
    expect(p.examDate).toBeUndefined()
    expect(p.daysRemaining).toBeUndefined()
  })
  it('records each mode switch with its time and ignores a flag-only change', () => {
    const r = mk()
    const a = rescopeShare(r.shares, 's1', 'owner', { mode: 'countdown' }, 10)
    if (!a.ok) throw new Error('x')
    const b = rescopeShare(a.shares, 's1', 'owner', { includeTargets: true }, 11)
    if (!b.ok) throw new Error('x')
    const c = rescopeShare(b.shares, 's1', 'owner', { mode: 'plan' }, 12)
    if (!c.ok) throw new Error('x')
    expect(c.share.scopeChanges).toEqual([
      { at: 10, from: 'plan', to: 'countdown' },
      { at: 12, from: 'countdown', to: 'plan' },
    ])
  })
  it('clamps days remaining at zero and refuses a bad date', () => {
    expect(daysUntil('2027-01-01', '2027-01-05')).toBe(0)
    expect(daysUntil('nope', '2027-01-05')).toBeNull()
  })
})

describe('PLN-236 owner leaves', () => {
  it('withdraws every share and states the counts first', () => {
    let shares = mk({ id: 'a', token: newShareToken(bytes(1)), visibility: 'invite' }).shares
    shares = mk({ id: 'b', planId: 'p2', token: newShareToken(bytes(2)) }, shares).shares
    shares = mk(
      {
        id: 'z',
        planId: 'p3',
        planOwnerId: 'other',
        actorId: 'other',
        token: newShareToken(bytes(3)),
      },
      shares,
    ).shares
    const ci = createInvite(shares[0]!, [], {
      id: 'i',
      actorId: 'owner',
      handle: 'sam',
      confirmedResolvedName: true,
      now: 1,
    })
    if (!ci.ok) throw new Error('x')
    expect(deletionSummary(shares, ci.invites, 'owner')).toEqual({
      activeShares: 2,
      pendingOrAcceptedInvites: 1,
    })
    const out = withdrawForOwner(shares, 'owner', 9)
    expect(out.revoked.map((s) => s.id).sort()).toEqual(['a', 'b'])
    expect(out.revoked.every((s) => s.revokedReason === 'owner_deleted')).toBe(true)
    expect(out.shares.find((s) => s.id === 'z')!.revokedAt).toBeNull()
    const token = newShareToken(bytes(1))
    expect(
      resolveShareRequest(out.shares, [], {
        token,
        now: 10,
        signedInHandle: null,
        isGroupMember: () => false,
      }),
    ).toEqual({ found: false })
  })
  it('exposes no transfer path', async () => {
    const mod = await import('../src/share/plan-share')
    expect(Object.keys(mod).filter((k) => /transfer|coowner|handover/i.test(k))).toEqual([])
  })
})

describe('PLN-237 what the owner learns', () => {
  it('a fresh share is empty, with no viewer fields at all', () => {
    const f = ownerFacts(mk().share, [], [])
    expect(f.empty).toBe(true)
    expect(f.copies).toBe(0)
    expect(f.notRecordedKey).toBe('plan.share.notRecorded')
    for (const k of FORBIDDEN_VIEWER_KEYS) expect(Object.keys(f)).not.toContain(k)
  })
  it('stored share rows carry none of the forbidden viewer keys', () => {
    const share = mk().share
    for (const k of FORBIDDEN_VIEWER_KEYS) expect(Object.keys(share)).not.toContain(k)
  })
  it('shows accepted handles as typed, in order, and copies as a bare total', () => {
    const r = mk({ visibility: 'invite' })
    const rows = [
      { shareId: 's1', state: 'accepted', recipientHandle: '@Lee', acceptedAt: 20 },
      { shareId: 's1', state: 'accepted', recipientHandle: '@Sam', acceptedAt: 10 },
      { shareId: 's1', state: 'pending', recipientHandle: '@Pat', acceptedAt: null },
    ]
    let counts = recordCopy([], 's1')
    counts = recordCopy(counts, 's1')
    const f = ownerFacts(r.share, rows, counts)
    expect(f.accepted).toEqual([
      { handle: '@Sam', at: 10 },
      { handle: '@Lee', at: 20 },
    ])
    expect(f.copies).toBe(2)
    expect(f.empty).toBe(false)
    expect(counts).toEqual([{ shareId: 's1', count: 2 }])
  })
  it('exports no per-person table', async () => {
    const mods = [
      await import('../src/share/plan-share'),
      await import('../src/share/plan-invite'),
      await import('../src/share/plan-view'),
    ]
    for (const m of mods)
      expect(Object.keys(m).filter((k) => /export|csv|download/i.test(k))).toEqual([])
  })
})
