import { describe, expect, it } from 'vitest'
import {
  COMPROMISE_LIMITS,
  COMPROMISE_SIGNALS,
  REKEY_BATCH_SIZE,
  assessment,
  assessmentRecord,
  cannotUndo,
  compromiseLimits,
  compromiseSignals,
  custodianSuspect,
  deviceUnderAssessment,
  freeze,
  notice,
  recoveryKeyExposed,
  rekey,
} from '../src/private-vault'

describe('compromise signals and limits', () => {
  it('lists the five signals and the five limits', () => {
    expect(compromiseSignals()).toEqual(COMPROMISE_SIGNALS)
    expect(COMPROMISE_SIGNALS.length).toBe(5)
    expect(compromiseLimits()).toEqual(COMPROMISE_LIMITS)
    expect(COMPROMISE_LIMITS.length).toBe(5)
  })

  it('returns the same lists on every call', () => {
    expect(compromiseSignals()).toBe(COMPROMISE_SIGNALS)
    expect(compromiseLimits()).toBe(COMPROMISE_LIMITS)
  })
})

describe('assessment', () => {
  it('opens one assessment per known signal and changes no key', () => {
    const opened = assessment({ signal: 'wrapFailsToOpenRepeatedly' })
    expect(opened.opened).toBe(true)
    expect(opened.signalRecorded).toBe(true)
    expect(opened.changesAnyKey).toBe(false)
    expect(opened.canBeClosedWithAReason).toBe(true)
  })

  it('refuses a signal it does not know', () => {
    expect(assessment({ signal: 'aBadFeeling' }).opened).toBe(false)
    expect(assessment({ signal: 'aBadFeeling' }).signalRecorded).toBe(false)
  })

  it('marks only the two signals a person can trigger', () => {
    const deviceCopy = assessment({
      signal: 'deviceReportsItsOwnKeyCopiedOrBackedUpOutsideTheProduct',
    })
    expect(deviceCopy.personTriggered).toBe(true)
    expect(assessment({ signal: 'personReportsALostDeviceThatWasUnlocked' }).personTriggered).toBe(
      true,
    )
    expect(assessment({ signal: 'chainMismatchAppears' }).personTriggered).toBe(false)
    expect(assessment({ signal: 'supportCaseDescribesASharedKey' }).personTriggered).toBe(false)
  })
})

describe('freeze', () => {
  it('writes new content under a fresh key and keeps reads working', () => {
    const frozen = freeze()
    expect(frozen.newWritesUseFreshKey).toBe(true)
    expect(frozen.readsContinueWithSuspectKey).toBe(true)
    expect(frozen.tagsNewKeyId).toBe(true)
    expect(frozen.recordedWithTime).toBe(true)
  })

  it('does not restore the old key for new writes when it lifts', () => {
    expect(freeze().liftingRestoresTheOldKeyForNewWrites).toBe(false)
    expect(freeze().personToldOnce).toBe(true)
  })
})

describe('rekey', () => {
  it('runs in batches of two hundred and commits each one', () => {
    const job = rekey({ recordsDone: 200, recordsLeft: 800 })
    expect(REKEY_BATCH_SIZE).toBe(200)
    expect(job.batchSize).toBe(200)
    expect(job.commitsEachBatch).toBe(true)
    expect(job.resumable).toBe(true)
    expect(job.progressAtMostOncePerMinute).toBe(true)
  })

  it('reports what is done and what is left', () => {
    const job = rekey({ recordsDone: 400, recordsLeft: 600 })
    expect(job.recordsDone).toBe(400)
    expect(job.recordsLeft).toBe(600)
    expect(job.complete).toBe(false)
  })

  it('is complete only when nothing is left', () => {
    expect(rekey({ recordsDone: 1000, recordsLeft: 0 }).complete).toBe(true)
  })
})

describe('cannotUndo', () => {
  it('says plainly what a re-key cannot recall', () => {
    const limits = cannotUndo()
    expect(limits.oldKeyReadEverythingBefore).toBe(true)
    expect(limits.cannotProveWhatWasRead).toBe(true)
    expect(limits.outsideCopiesStayReadable).toBe(true)
    expect(limits.statedBesideTheResponseSteps).toBe(true)
    expect(limits.residualRecordsNamedInTheReport).toBe(true)
  })
})

describe('deviceUnderAssessment', () => {
  it('marks the device and blocks wrapping and approvals', () => {
    const device = deviceUnderAssessment()
    expect(device.marked).toBe(true)
    expect(device.canWrap).toBe(false)
    expect(device.canApproveNewDevices).toBe(false)
  })

  it('keeps the device working and offers removal next to the mark', () => {
    const device = deviceUnderAssessment()
    expect(device.canReadAndWrite).toBe(true)
    expect(device.removalOfferedNextToTheMark).toBe(true)
    expect(device.reenrollNeedsAnotherDeviceOrRecoveryKey).toBe(true)
  })
})

describe('notice', () => {
  it('tells only the owner for a personal vault', () => {
    const personal = notice({ scope: 'personal', custodians: 3 })
    expect(personal.reaches).toBe('ownerOnly')
    expect(personal.notices).toBe(1)
  })

  it('tells every custodian and owner for a workspace key', () => {
    const workspace = notice({ scope: 'workspace', custodians: 3 })
    expect(workspace.reaches).toBe('everyCustodianAndOwner')
    expect(workspace.notices).toBe(3)
    expect(workspace.custodianCanRefuse).toBe(true)
  })

  it('names the signal in plain words and never a device fingerprint', () => {
    const personal = notice({ scope: 'personal', custodians: 1 })
    expect(personal.namesSignalKindInPlainWords).toBe(true)
    expect(personal.namesDeviceFingerprint).toBe(false)
    expect(personal.decisionNeedsStepUp).toBe(true)
    expect(personal.custodianCanRefuse).toBe(false)
  })
})

describe('custodianSuspect', () => {
  it('moves the epoch and leaves the other custodian wraps alone', () => {
    const response = custodianSuspect()
    expect(response.usesTheRemovalPath).toBe(true)
    expect(response.newEpoch).toBe(true)
    expect(response.otherCustodianWrapsUnchanged).toBe(true)
    expect(response.removedDeviceMarked).toBe(true)
  })

  it('admits the removed custodian keeps what they already hold', () => {
    expect(custodianSuspect().contentBeforeRotationStaysReadableToThem).toBe(true)
    expect(custodianSuspect().rekeyReportsResiduals).toBe(true)
  })
})

describe('recoveryKeyExposed', () => {
  it('makes a new split and retires the old shares', () => {
    const response = recoveryKeyExposed({ custodiansAvailable: 4, threshold: 3 })
    expect(response.newSplit).toBe(true)
    expect(response.oldSharesRetired).toBe(true)
    expect(response.oldShareRefused).toBe(true)
    expect(response.escrowOff).toBe(false)
  })

  it('turns escrow off when there are too few custodians for a new split', () => {
    const short = recoveryKeyExposed({ custodiansAvailable: 1, threshold: 3 })
    expect(short.escrowOff).toBe(true)
    expect(short.oldShareRefused).toBe(false)
  })

  it('does not rotate the workspace key and separates the two facts in the notice', () => {
    const response = recoveryKeyExposed({ custodiansAvailable: 4, threshold: 3 })
    expect(response.rotatesTheWorkspaceKey).toBe(false)
    expect(response.noticeSeparatesTheTwoFacts).toBe(true)
  })
})

describe('assessmentRecord', () => {
  it('records the decision and never the key or the content', () => {
    const record = assessmentRecord()
    expect(record.records).toContain('signalKind')
    expect(record.records).toContain('residualCount')
    expect(record.neverRecords).toContain('keyBytes')
    expect(record.neverRecords).toContain('recordTitles')
    expect(record.neverRecords).toContain('supportCaseContents')
  })

  it('is readable by the owner, exportable and survives closing', () => {
    const record = assessmentRecord()
    expect(record.readableByOwner).toBe(true)
    expect(record.exportable).toBe(true)
    expect(record.survivesClosing).toBe(true)
  })
})
