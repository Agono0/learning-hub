import { describe, expect, it } from 'vitest'
import {
  CHAIN_COMPACT_DAYS,
  CONFLICT_LIMITS,
  CONFLICT_NOTICE_DAYS,
  LONG_OFFLINE_DAYS,
  OLD_BRANCH_DAYS,
  basedOnAVersion,
  conflictCopy,
  conflictLimits,
  conflictUnderAHold,
  divergentEdit,
  fileConflict,
  longAbsence,
  nameAndBodyConflict,
  personAndBot,
  unseenConflict,
} from '../src/private-vault'

describe('conflict limits', () => {
  it('states the six things an offline conflict cannot promise', () => {
    expect(conflictLimits()).toEqual(CONFLICT_LIMITS)
    expect(CONFLICT_LIMITS.length).toBe(6)
    expect(CHAIN_COMPACT_DAYS).toBe(90)
  })
})

describe('basedOnAVersion', () => {
  it('applies a change based on the current version', () => {
    const same = basedOnAVersion({ baseVersion: 4, currentVersion: 4 })
    expect(same.appliesDirectly).toBe(true)
    expect(same.divergent).toBe(false)
    expect(same.baseIsInsideTheSignedPayload).toBe(true)
    expect(same.keepsAChain).toBe(true)
  })

  it('sends a change based on an older version down the conflict path', () => {
    const old = basedOnAVersion({ baseVersion: 3, currentVersion: 4 })
    expect(old.appliesDirectly).toBe(false)
    expect(old.divergent).toBe(true)
    expect(old.compactsAfterDays).toBe(CHAIN_COMPACT_DAYS)
  })
})

describe('divergentEdit', () => {
  it('keeps both versions and never merges', () => {
    const divergent = divergentEdit()
    expect(divergent.keepsBothVersions).toBe(true)
    expect(divergent.attemptsATextMerge).toBe(false)
    expect(divergent.marksTheItemAsNeedingAChoice).toBe(true)
    expect(divergent.recordsThePick).toBe(true)
    expect(divergent.keepsTheBranchReadable).toBe(true)
    expect(divergent.aQuickPickCanLoseWork).toBe(true)
  })
})

describe('fileConflict', () => {
  it('keeps both files downloadable before a choice', () => {
    const open = fileConflict({ chosen: false })
    expect(open.mergeAttempted).toBe(false)
    expect(open.bothDownloadable).toBe(true)
    expect(open.showsBothSizesAndTimes).toBe(true)
    expect(open.keepsBothChunkManifests).toBe(true)
    expect(open.reEncryptsForTheChoice).toBe(false)
    expect(open.branchNameGetsASuffix).toBe(false)
  })

  it('suffixes the branch name once one is chosen', () => {
    const chosen = fileConflict({ chosen: true })
    expect(chosen.bothDownloadable).toBe(false)
    expect(chosen.branchNameGetsASuffix).toBe(true)
  })
})

describe('unseenConflict', () => {
  it('stays visible in the list and in the admin count', () => {
    const unseen = unseenConflict({ ageDays: 1, folderDeleted: false })
    expect(unseen.markedInTheList).toBe(true)
    expect(unseen.countedForAdmins).toBe(true)
    expect(unseen.clearsOnDismissal).toBe(false)
    expect(unseen.notifiesTheOwnerOnceAtDays).toBe(CONFLICT_NOTICE_DAYS)
    expect(unseen.keepsBothVersions).toBe(true)
  })

  it('goes away with a deleted folder', () => {
    expect(unseenConflict({ ageDays: 60, folderDeleted: true }).markedInTheList).toBe(false)
    expect(unseenConflict({ ageDays: 60, folderDeleted: true }).removedWithADeletedFolder).toBe(
      true,
    )
  })
})

describe('conflictCopy', () => {
  it('makes a new item with its own key and no inherited shares', () => {
    const copy = conflictCopy({ copied: true })
    expect(copy.newItemHasANewId).toBe(true)
    expect(copy.inheritsTheOriginalShares).toBe(false)
    expect(copy.endsTheConflict).toBe(true)
    expect(copy.recordedWithALink).toBe(true)
    expect(copy.nameSuffixIsEditable).toBe(true)
  })

  it('admits the copy doubles storage and can drift', () => {
    const copy = conflictCopy({ copied: true })
    expect(copy.doublesTheStorage).toBe(true)
    expect(copy.canDriftFromTheOriginal).toBe(true)
    expect(conflictCopy({ copied: false }).endsTheConflict).toBe(false)
  })
})

describe('conflictUnderAHold', () => {
  it('keeps the branch while the hold stands', () => {
    const held = conflictUnderAHold({ holdReleased: false })
    expect(held.editingAllowed).toBe(true)
    expect(held.pickRemovesTheBranch).toBe(false)
    expect(held.branchMarkedHeld).toBe(true)
    expect(held.copyAllowed).toBe(true)
    expect(held.accumulationAccepted).toBe(true)
  })

  it('lets a release free the branch', () => {
    expect(conflictUnderAHold({ holdReleased: true }).pickRemovesTheBranch).toBe(true)
    expect(conflictUnderAHold({ holdReleased: true }).branchMarkedHeld).toBe(false)
  })
})

describe('personAndBot', () => {
  it('refuses a bot the resolve act and blocks its next write', () => {
    const bot = personAndBot({ actor: 'bot' })
    expect(bot.botCanResolve).toBe(false)
    expect(bot.refusesTheBotsNextWriteUntilResolved).toBe(true)
    expect(bot.tellsTheBotsCreatorOnce).toBe(true)
    expect(bot.showsTheBotAndItsCreator).toBe(true)
  })

  it('lets a person resolve without the bot lines', () => {
    const person = personAndBot({ actor: 'person' })
    expect(person.botCanResolve).toBe(false)
    expect(person.showsTheBotAndItsCreator).toBe(false)
    expect(person.refusesTheBotsNextWriteUntilResolved).toBe(false)
  })
})

describe('longAbsence', () => {
  it('shows the age and the old branch line past thirty days', () => {
    const old = longAbsence({ branchAgeDays: 31, offlineDays: 10 })
    expect(old.showsTheAgeInDays).toBe(true)
    expect(old.showsTheOldBranchLine).toBe(true)
    expect(old.reviewsItemsBeforeSyncing).toBe(false)
    expect(old.oldBranchDays).toBe(OLD_BRANCH_DAYS)
  })

  it('asks a device offline past ninety days to review first', () => {
    expect(longAbsence({ branchAgeDays: 5, offlineDays: 91 }).reviewsItemsBeforeSyncing).toBe(true)
    expect(
      longAbsence({ branchAgeDays: 5, offlineDays: LONG_OFFLINE_DAYS }).reviewsItemsBeforeSyncing,
    ).toBe(false)
    expect(longAbsence({ branchAgeDays: 5, offlineDays: 91 }).compactionRemovesABranch).toBe(false)
  })
})

describe('nameAndBodyConflict', () => {
  it('reports the name and the body as two lines', () => {
    const conflict = nameAndBodyConflict({ chosen: 'body' })
    expect(conflict.reportedAsTwoLines).toBe(true)
    expect(conflict.choosingTheBodyChoosesTheName).toBe(false)
    expect(conflict.choosingTheNameUpdatesTheIndex).toBe(false)
    expect(conflict.keepsTheBranchNameIndexValue).toBe(true)
  })

  it('updates the index when the name is chosen', () => {
    expect(nameAndBodyConflict({ chosen: 'name' }).choosingTheNameUpdatesTheIndex).toBe(true)
    expect(nameAndBodyConflict({ chosen: 'name' }).exportSuffixCarriesTheBranchName).toBe(true)
  })
})
