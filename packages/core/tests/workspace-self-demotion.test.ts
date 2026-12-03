/**
 * Self-demotion (spec 11 PRM-105).
 *
 * The two constraints that matter are the last admin (rule 2) and an open ownership
 * transfer (rule 1); everything else here is about refusing the moves that are not
 * demotions at all — raising your own role, or "demoting" yourself to your own role.
 */
import { describe, expect, it } from 'vitest'
import { decideSelfDemotion, selfDemotionNotice } from '../src/workspace/self-demotion'

const base = {
  actorId: 'me',
  targetId: 'me',
  currentRole: 'admin',
  newRole: 'editor',
  adminCount: 2,
  ownerCount: 1,
}

describe('decideSelfDemotion (PRM-105)', () => {
  it('allows an admin to step down while another admin remains', () => {
    const decision = decideSelfDemotion(base)
    expect(decision.ok).toBe(true)
    if (decision.ok) expect(decision.audit.action).toBe('member.self_demoted')
  })

  it('refuses the last admin stepping down', () => {
    const decision = decideSelfDemotion({ ...base, adminCount: 1 })
    expect(decision.ok).toBe(false)
    if (!decision.ok) expect(decision.reason).toContain('last admin')
  })

  it('refuses an owner demoting themselves while a transfer is open', () => {
    const decision = decideSelfDemotion({
      ...base,
      currentRole: 'owner',
      newRole: 'admin',
      ownerCount: 2,
      transferPending: true,
    })
    expect(decision.ok).toBe(false)
    if (!decision.ok) expect(decision.reason).toContain('transfer is open')
  })

  it('refuses the only owner stepping down', () => {
    const decision = decideSelfDemotion({
      ...base,
      currentRole: 'owner',
      newRole: 'admin',
      ownerCount: 1,
    })
    expect(decision.ok).toBe(false)
    if (!decision.ok) expect(decision.reason).toContain('only owner')
  })

  it('refuses raising your own role', () => {
    const decision = decideSelfDemotion({ ...base, currentRole: 'editor', newRole: 'admin' })
    expect(decision.ok).toBe(false)
    if (!decision.ok) expect(decision.reason).toContain('cannot raise')
  })

  it('refuses a no-op and someone else’s role', () => {
    expect(decideSelfDemotion({ ...base, newRole: 'admin' }).ok).toBe(false)
    expect(decideSelfDemotion({ ...base, targetId: 'someone-else' }).ok).toBe(false)
  })

  it('names what the dialog must say the person loses (rule 5)', () => {
    const notice = selfDemotionNotice('viewer')
    expect(notice.irreversibilityKey).toBe('principals.selfDemote.irreversible')
    expect(notice.lostKeys).toContain('members.manage')
    expect(notice.lostKeys).toContain('content.edit')
    expect(notice.lostKeys).toContain('content.comment')
  })
})
