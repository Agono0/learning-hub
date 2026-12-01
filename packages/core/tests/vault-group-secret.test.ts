/** A group secret (ENC-940 to ENC-949). */
import { describe, expect, it } from 'vitest'
import {
  GROUP_SECRET_LIMITS,
  REWRAP_DEAD_END_LINE,
  ROTATION_REMINDER_DAYS,
  addMember,
  audience,
  canOpen,
  createGroupSecret,
  folderAdminCanAddMember,
  folderReaderSeesNameOnly,
  folderShareAddsMembers,
  groupSecretLimits,
  isStaleWrap,
  lastRevealPerMember,
  memberLeavesWorkspace,
  moveChangesMembers,
  oldValueKept,
  plainItemSuggestion,
  recordReveal,
  recordSurvivesRemoval,
  remedyForLastMember,
  removeMember,
  rewrapForMember,
  rotationAgeDays,
  rotationReminder,
  rotatesOnSchedule,
  staleWrapDecision,
} from '../src/private-vault/group-secret'

const T0 = 1_700_000_000_000
const DAY = 86_400_000

const state = () =>
  createGroupSecret({
    itemId: 'item-1',
    members: [
      { memberId: 'alice', keyVersion: 1 },
      { memberId: 'bob', keyVersion: 1 },
    ],
    now: T0,
  })

describe('the item and its audience (ENC-940)', () => {
  it('gives each member their own wrap and opens only with a matching key version', () => {
    const s = state()
    expect(audience(s)).toEqual(['alice', 'bob'])
    expect(canOpen(s, 'alice', 1)).toBe(true)
    expect(canOpen(s, 'bob', 1)).toBe(true)
    expect(canOpen(s, 'carol', 1)).toBe(false)
    expect(canOpen(s, 'alice', 2)).toBe(false)
  })

  it('refuses the same member twice', () => {
    expect(() =>
      createGroupSecret({
        itemId: 'i',
        members: [
          { memberId: 'alice', keyVersion: 1 },
          { memberId: 'alice', keyVersion: 1 },
        ],
        now: T0,
      }),
    ).toThrow(/same_member_twice/)
  })
})

describe('adding a member (ENC-941)', () => {
  it('needs the manage grant and wraps once without re-encrypting the value', () => {
    const s = state()
    const denied = addMember(s, { actorHasManage: false, memberId: 'carol', keyVersion: 1, at: T0 })
    expect(denied.reason).toBe('needs_manage')
    expect(denied.state).toBe(s)
    const added = addMember(s, { actorHasManage: true, memberId: 'carol', keyVersion: 1, at: T0 })
    expect(added.ok).toBe(true)
    expect(added.valueReEncrypted).toBe(false)
    expect(added.state.keyGeneration).toBe(s.keyGeneration)
    expect(audience(added.state)).toEqual(['alice', 'bob', 'carol'])
    expect(canOpen(added.state, 'carol', 1)).toBe(true)
    expect(added.record).toEqual({ kind: 'member_added', memberId: 'carol', at: T0 })
  })

  it('refuses a member who is already in the audience', () => {
    expect(
      addMember(state(), { actorHasManage: true, memberId: 'bob', keyVersion: 1, at: T0 }).reason,
    ).toBe('same_member_twice')
  })
})

describe('a member whose key changes (ENC-942)', () => {
  it('rewraps for the new version and drops the old wrap', () => {
    const s = state()
    const result = rewrapForMember(s, { memberId: 'alice', newKeyVersion: 2, at: T0 + 1 })
    expect(result.ok).toBe(true)
    expect(canOpen(result.state, 'alice', 2)).toBe(true)
    expect(canOpen(result.state, 'alice', 1)).toBe(false)
    expect(result.state.wraps).toHaveLength(2)
    expect(result.record).toEqual({
      kind: 'rewrapped',
      memberId: 'alice',
      keyVersion: 2,
      at: T0 + 1,
    })
    expect(rewrapForMember(s, { memberId: 'nobody', newKeyVersion: 2, at: T0 }).reason).toBe(
      'not_a_member',
    )
  })

  it('refuses an old key version and asks a manage holder to rewrap', () => {
    const s = state()
    expect(isStaleWrap({ memberId: 'alice', keyVersion: 1 }, 2)).toBe(true)
    expect(staleWrapDecision(s, 'alice', 2)).toEqual({ open: false, asksForRewrap: true })
    expect(staleWrapDecision(s, 'alice', 1)).toEqual({ open: true, asksForRewrap: false })
    expect(staleWrapDecision(s, 'nobody', 1)).toEqual({ open: false, asksForRewrap: false })
    expect(REWRAP_DEAD_END_LINE).toBe('vault.group_secret.asks_a_manager_to_rewrap')
  })
})

describe('removing a member (ENC-943, ENC-948, ENC-945)', () => {
  it('deletes the wrap and rotates the value under a new per item key', () => {
    const s = state()
    const result = removeMember(s, { memberId: 'bob', at: T0 + DAY })
    expect(result.ok).toBe(true)
    expect(result.rotated).toBe(true)
    expect(result.state.keyGeneration).toBe(s.keyGeneration + 1)
    expect(result.state.lastRotatedAt).toBe(T0 + DAY)
    expect(audience(result.state)).toEqual(['alice'])
    expect(canOpen(result.state, 'bob', 1)).toBe(false)
    expect(result.line).toBe('vault.group_secret.rotated')
    expect(oldValueKept()).toBe(false)
  })

  it('names a member with a stale key version as needing a rewrap', () => {
    const result = removeMember(state(), {
      memberId: 'bob',
      at: T0,
      currentKeyVersions: { alice: 2 },
    })
    expect(result.needsRewrap).toEqual(['alice'])
  })

  it('refuses removing the last member and points at deleting the item', () => {
    const one = createGroupSecret({
      itemId: 'i',
      members: [{ memberId: 'alice', keyVersion: 1 }],
      now: T0,
    })
    expect(removeMember(one, { memberId: 'alice', at: T0 }).reason).toBe('last_member')
    expect(remedyForLastMember()).toBe('delete_the_item')
    expect(removeMember(one, { memberId: 'nobody', at: T0 }).reason).toBe('not_a_member')
  })

  it('runs the rotation without a leaver and hands manage to the admin when they were the only holder', () => {
    const result = memberLeavesWorkspace(state(), {
      memberId: 'bob',
      at: T0,
      wasOnlyManageHolder: true,
    })
    expect(result.ok).toBe(true)
    expect(result.rotated).toBe(true)
    expect(result.adminGetsManage).toBe(true)
    expect(
      memberLeavesWorkspace(state(), { memberId: 'bob', at: T0, wasOnlyManageHolder: false })
        .adminGetsManage,
    ).toBe(false)
  })
})

describe('rotation age (ENC-944)', () => {
  it('reminds at ninety days and never rotates on a schedule', () => {
    const s = state()
    expect(ROTATION_REMINDER_DAYS).toBe(90)
    expect(rotationAgeDays(s, T0 + 89 * DAY)).toBe(89)
    expect(rotationReminder(s, T0 + 89 * DAY).show).toBe(false)
    const due = rotationReminder(s, T0 + 90 * DAY)
    expect(due.show).toBe(true)
    expect(due.rotators).toBe('anyone_with_manage')
    expect(rotatesOnSchedule()).toBe(false)
  })
})

describe('one member, folders and reveals (ENC-945, ENC-946, ENC-947)', () => {
  it('suggests a plain item once for a single member item', () => {
    const one = createGroupSecret({
      itemId: 'i',
      members: [{ memberId: 'alice', keyVersion: 1 }],
      now: T0,
    })
    expect(plainItemSuggestion(one)).toEqual({ show: false, line: null })
    const fresh = { ...one, plainSuggestionShown: false }
    expect(plainItemSuggestion(fresh)).toEqual({
      show: true,
      line: 'vault.group_secret.suggests_a_plain_item',
    })
    expect(plainItemSuggestion(state()).show).toBe(false)
  })

  it('keeps the folder audience out of the member list', () => {
    expect(folderShareAddsMembers()).toBe(false)
    expect(folderReaderSeesNameOnly()).toBe(true)
    expect(folderAdminCanAddMember()).toBe(false)
    expect(moveChangesMembers()).toBe(false)
  })

  it('records a reveal per member and keeps the record when a member leaves', () => {
    let events = recordReveal([], { kind: 'reveal', memberId: 'alice', at: T0 })
    events = recordReveal(events, { kind: 'reveal', memberId: 'alice', at: T0 + 5 })
    events = recordReveal(events, { kind: 'copy', memberId: 'bob', at: T0 + 9 })
    expect(lastRevealPerMember(events)).toEqual({ alice: T0 + 5 })
    expect(recordSurvivesRemoval(events)).toBe(events)
    expect(JSON.stringify(events)).not.toContain('value')
  })
})

describe('the stated limits (ENC-949)', () => {
  it('states seven limits', () => {
    expect(groupSecretLimits()).toHaveLength(7)
    expect(GROUP_SECRET_LIMITS).toContain('cannot_change_the_credential_at_its_own_service')
    expect(GROUP_SECRET_LIMITS).toContain('a_security_rule_beats_a_convenient_shared_item')
  })
})
