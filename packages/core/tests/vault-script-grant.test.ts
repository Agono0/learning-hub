import { describe, expect, it } from 'vitest'
import {
  BAD_KEY_PAUSE_THRESHOLD,
  GRANT_LEVELS,
  SCRIPT_GRANT_LIMITS,
  SCRIPT_RECORD_DAYS,
  departingPerson,
  failedUnwrap,
  folderGrant,
  grantLevel,
  scriptAndPersonEdit,
  scriptGrantLimits,
  scriptMachine,
  scriptRecord,
  serviceIdentity,
  withdrawnGrant,
} from '../src/private-vault'

describe('script grant limits', () => {
  it('states the six things a grant cannot promise', () => {
    expect(scriptGrantLimits()).toEqual(SCRIPT_GRANT_LIMITS)
    expect(SCRIPT_GRANT_LIMITS.length).toBe(6)
    expect(SCRIPT_RECORD_DAYS).toBe(90)
  })
})

describe('serviceIdentity', () => {
  it('opens a granted item and refuses one it was not granted', () => {
    const granted = serviceIdentity({ grantedItemIds: ['i1', 'i2'], itemId: 'i2' })
    expect(granted.canOpenTheItem).toBe(true)
    expect(granted.hasItsOwnKeyPair).toBe(true)
    expect(granted.privateKeyInTheVault).toBe(false)
    expect(granted.grantIsSeparateFromAShare).toBe(true)
    expect(serviceIdentity({ grantedItemIds: ['i1'], itemId: 'i9' }).canOpenTheItem).toBe(false)
  })

  it('names the purpose line', () => {
    expect(serviceIdentity({ grantedItemIds: [], itemId: 'i1' }).namesThePurposeLine).toBe(true)
  })
})

describe('grantLevel', () => {
  it('gives read and optionally write and nothing else', () => {
    const read = grantLevel({ level: 'read' })
    expect(read.levels).toEqual(GRANT_LEVELS)
    expect(read.canWriteANewVersion).toBe(false)
    expect(read.canDelete).toBe(false)
    expect(read.canShare).toBe(false)
    expect(read.canCreateAnItem).toBe(false)
    expect(read.canMove).toBe(false)
  })

  it('lets a write grant write a version but never delete', () => {
    const write = grantLevel({ level: 'read-write' })
    expect(write.canWriteANewVersion).toBe(true)
    expect(write.canDelete).toBe(false)
    expect(write.notifiesReaders).toBe(false)
  })
})

describe('withdrawnGrant', () => {
  it('denies the next request and admits a fetched key still opens', () => {
    const withdrawn = withdrawnGrant({ itemKeyRotated: false })
    expect(withdrawn.nextRequestDenied).toBe(true)
    expect(withdrawn.aFetchedWrappedKeyStillOpens).toBe(true)
    expect(withdrawn.rotationIsWhatMakesItReal).toBe(false)
    expect(withdrawn.statesBothFactsOnTheScreen).toBe(true)
    expect(withdrawn.offersRotationInTheSameScreen).toBe(true)
  })

  it('closes the fetched key once the item key is rotated', () => {
    const rotated = withdrawnGrant({ itemKeyRotated: true })
    expect(rotated.aFetchedWrappedKeyStillOpens).toBe(false)
    expect(rotated.rotationIsWhatMakesItReal).toBe(true)
  })
})

describe('folderGrant', () => {
  it('leaves an item added later closed under a current only grant', () => {
    const current = folderGrant({ coversFutureItems: false, itemAddedLater: true })
    expect(current.coversCurrentItems).toBe(true)
    expect(current.coversFutureItems).toBe(false)
    expect(current.reachesAnItemAddedLater).toBe(false)
    expect(current.aLaggingClientLeavesItClosed).toBe(true)
  })

  it('reaches a later item when the person chose future items', () => {
    expect(
      folderGrant({ coversFutureItems: true, itemAddedLater: true }).reachesAnItemAddedLater,
    ).toBe(true)
    expect(
      folderGrant({ coversFutureItems: true, itemAddedLater: true })
        .changingTheChoiceAddsTheMissedWraps,
    ).toBe(true)
  })
})

describe('scriptMachine', () => {
  it('says the key lives on the script machine and holds a new origin', () => {
    const unknown = scriptMachine({ knownOrigin: false })
    expect(unknown.saysTheKeyLivesOnTheScriptsMachine).toBe(true)
    expect(unknown.showsLastUseAndOrigin).toBe(true)
    expect(unknown.holdsANewOriginAfterItsFirstRequest).toBe(true)
    expect(unknown.canReachAVaultTheGranterCannotRead).toBe(false)
    expect(unknown.rateLimitedPerIdentity).toBe(true)
  })

  it('passes a known origin', () => {
    expect(scriptMachine({ knownOrigin: true }).holdsANewOriginAfterItsFirstRequest).toBe(false)
  })
})

describe('scriptRecord', () => {
  it('records identity, item, action, result and time and no content', () => {
    const record = scriptRecord()
    expect(record.fields).toEqual(['identity', 'itemId', 'action', 'result', 'time'])
    expect(record.holdsTheName).toBe(false)
    expect(record.holdsTheBody).toBe(false)
    expect(record.readsCountedPerHour).toBe(true)
    expect(record.readableByAdminsAndTheGranter).toBe(true)
    expect(record.keptForDays).toBe(SCRIPT_RECORD_DAYS)
  })
})

describe('failedUnwrap', () => {
  it('returns no grant before any unwrap attempt', () => {
    const noGrant = failedUnwrap({ hasGrant: false, badKeyInAnHour: 0 })
    expect(noGrant.code).toBe('no-grant')
    expect(noGrant.carriesItemDetail).toBe(false)
    expect(noGrant.pausesTheIdentity).toBe(false)
  })

  it('pauses the identity after three bad keys and lets only the granter clear it', () => {
    const bad = failedUnwrap({ hasGrant: true, badKeyInAnHour: BAD_KEY_PAUSE_THRESHOLD })
    expect(bad.code).toBe('bad-key')
    expect(bad.pausesTheIdentity).toBe(true)
    expect(bad.clearsThePauseByTheScript).toBe(false)
    expect(failedUnwrap({ hasGrant: true, badKeyInAnHour: 2 }).code).toBe(null)
  })
})

describe('departingPerson', () => {
  it('withdraws an unadopted grant at departure without rotating keys', () => {
    const gone = departingPerson({ adopted: false })
    expect(gone.unadoptedGrantsWithdrawn).toBe(true)
    expect(gone.rotatesItemKeys).toBe(false)
    expect(gone.offersRotation).toBe(true)
    expect(gone.listsTheIdentitiesWithCounts).toBe(true)
    expect(gone.anAdminCanTakeOver).toBe(true)
  })

  it('records a takeover', () => {
    const adopted = departingPerson({ adopted: true })
    expect(adopted.unadoptedGrantsWithdrawn).toBe(false)
    expect(adopted.takeoverRecorded).toBe(true)
  })
})

describe('scriptAndPersonEdit', () => {
  it('produces a conflict on a divergent write and never merges', () => {
    const divergent = scriptAndPersonEdit({ divergent: true })
    expect(divergent.carriesABaseVersion).toBe(true)
    expect(divergent.producesAConflict).toBe(true)
    expect(divergent.merges).toBe(false)
    expect(divergent.scriptCanResolve).toBe(false)
    expect(divergent.noticesNameTheIdentity).toBe(true)
    expect(divergent.tellsTheGranterOnce).toBe(true)
  })

  it('applies a write based on the current version', () => {
    const same = scriptAndPersonEdit({ divergent: false })
    expect(same.producesAConflict).toBe(false)
    expect(same.noticesNameTheIdentity).toBe(false)
  })
})
