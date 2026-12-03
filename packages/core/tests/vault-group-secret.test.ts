import { describe, expect, it } from 'vitest'
import {
  GROUP_SECRET_LIMITS,
  GROUP_SECRET_ROTATION_DAYS,
  addAMember,
  groupSecret,
  groupSecretInAFolder,
  groupSecretLimits,
  memberKeyChanged,
  memberLeaves,
  oneMember,
  removeAMember,
  revealRecord,
  rotationAge,
} from '../src/vault'

describe('group secret limits', () => {
  it('states the six things a group secret cannot promise', () => {
    expect(groupSecretLimits()).toEqual(GROUP_SECRET_LIMITS)
    expect(GROUP_SECRET_LIMITS.length).toBe(6)
    expect(GROUP_SECRET_ROTATION_DAYS).toBe(90)
  })
})

describe('groupSecret', () => {
  it('wraps once per member and has no shared passphrase', () => {
    const secret = groupSecret({ members: 4 })
    expect(secret.wraps).toBe(4)
    expect(secret.sharedPassphrase).toBe(false)
    expect(secret.theMemberListIsTheAudience).toBe(true)
    expect(secret.aMemberCanOpenAnotherMembersCopy).toBe(false)
    expect(secret.showsWhoIsInTheAudience).toBe(true)
  })
})

describe('addAMember', () => {
  it('needs the manage grant and does not re-encrypt', () => {
    expect(addAMember({ hasManageGrant: false }).allowed).toBe(false)
    const added = addAMember({ hasManageGrant: true })
    expect(added.allowed).toBe(true)
    expect(added.reEncryptsTheValue).toBe(false)
    expect(added.writesOneWrapRow).toBe(true)
    expect(added.opensAtTheNextSync).toBe(true)
    expect(added.recordedOnTheItem).toBe(true)
  })
})

describe('memberKeyChanged', () => {
  it('marks a stale wrap and needs a manage holder', () => {
    const stale = memberKeyChanged({ wrapKeyVersion: 1, memberKeyVersion: 2 })
    expect(stale.stale).toBe(true)
    expect(stale.rewrapsAtTheNextUnlock).toBe(true)
    expect(stale.needsTheManageGrant).toBe(true)
    expect(stale.locksThePersonOutUntilThen).toBe(true)
    expect(memberKeyChanged({ wrapKeyVersion: 2, memberKeyVersion: 2 }).stale).toBe(false)
  })
})

describe('removeAMember', () => {
  it('rotates the value and keeps no old value', () => {
    const removed = removeAMember({ staleKeyMembers: 1 })
    expect(removed.deletesTheWrap).toBe(true)
    expect(removed.reEncryptsUnderANewKey).toBe(true)
    expect(removed.keepsTheOldValue).toBe(false)
    expect(removed.needsEveryMemberOnline).toBe(false)
    expect(removed.namesTheStaleMembers).toBe(true)
    expect(removed.saysTheValueCannotBeRecalled).toBe(true)
    expect(removeAMember({ staleKeyMembers: 0 }).namesTheStaleMembers).toBe(false)
  })
})

describe('rotationAge', () => {
  it('reminds at ninety days and never rotates on its own', () => {
    expect(rotationAge({ daysSinceRotation: 89 }).reminderShown).toBe(false)
    expect(rotationAge({ daysSinceRotation: 90 }).reminderShown).toBe(true)
    const reminder = rotationAge({ daysSinceRotation: 120 })
    expect(reminder.reminderDays).toBe(GROUP_SECRET_ROTATION_DAYS)
    expect(reminder.rotatesOnItsOwn).toBe(false)
    expect(reminder.namesWhoCanRotate).toBe(true)
    expect(reminder.shownOnOpen).toBe(true)
  })
})

describe('oneMember', () => {
  it('opens and refuses removing the last member', () => {
    const single = oneMember()
    expect(single.opens).toBe(true)
    expect(single.suggestsAPlainItem).toBe(true)
    expect(single.refusesRemovingTheLastMember).toBe(true)
    expect(single.remedyIsDeletingTheItem).toBe(true)
    expect(single.suggestsOnce).toBe(true)
  })
})

describe('groupSecretInAFolder', () => {
  it('does not inherit the folder audience', () => {
    const inFolder = groupSecretInAFolder({ folderReader: true })
    expect(inFolder.inheritsTheFoldersAudience).toBe(false)
    expect(inFolder.seesTheName).toBe(true)
    expect(inFolder.opensTheValue).toBe(false)
    expect(inFolder.theFolderAdminCanAddAMember).toBe(false)
    expect(inFolder.movingBetweenFoldersChangesTheMembers).toBe(false)
  })
})

describe('revealRecord', () => {
  it('records who revealed and never the value', () => {
    const record = revealRecord({ memberRevealed: true })
    expect(record.recordsThePersonAndTheTime).toBe(true)
    expect(record.recordsTheValue).toBe(false)
    expect(record.visibleToTheMembers).toBe(true)
    expect(record.removedWithTheItem).toBe(true)
    expect(record.survivesAMembersRemoval).toBe(true)
    expect(revealRecord({ memberRevealed: false }).visibleToTheMembers).toBe(false)
  })
})

describe('memberLeaves', () => {
  it('rotates without the leaver and hands the manage grant to an admin', () => {
    const left = memberLeaves({ wasTheOnlyManager: true })
    expect(left.deletesTheWrap).toBe(true)
    expect(left.rotatesWithoutTheLeaver).toBe(true)
    expect(left.opensForTheLeaver).toBe(false)
    expect(left.givesTheAdminTheManageGrant).toBe(true)
    expect(left.namesTheRemovalAndRotation).toBe(true)
    expect(memberLeaves({ wasTheOnlyManager: false }).givesTheAdminTheManageGrant).toBe(false)
  })
})
