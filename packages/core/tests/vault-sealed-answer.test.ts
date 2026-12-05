import { describe, expect, it } from 'vitest'
import {
  REPLACED_CIPHERTEXT_HOURS,
  SEALED_CAP_BYTES,
  SEALED_CHUNK_BYTES,
  SEALED_LIMITS,
  afterDeadline,
  openAtDeadline,
  receipt,
  receiptCheck,
  replaceAnswer,
  sealSubmission,
  sealedFile,
  sealedLimits,
  severalTeachers,
  type Receipt,
} from '../src/private-vault'

const HOUR = 60 * 60 * 1000
const T0 = 1_800_000_000_000
const MIB = 1024 * 1024

describe('sealed limits', () => {
  it('lists the six things a seal cannot do', () => {
    expect(sealedLimits()).toEqual(SEALED_LIMITS)
    expect(SEALED_LIMITS.length).toBe(6)
    expect(SEALED_LIMITS).toContain('aSealCannotStopATeacherWithTheKeyReadingEarly')
  })

  it('returns the same list on every call', () => {
    expect(sealedLimits()).toBe(SEALED_LIMITS)
  })
})

describe('sealSubmission', () => {
  it('wraps a fresh key once per teacher and keeps the service out', () => {
    const sealed = sealSubmission({ teachers: 3 })
    expect(sealed.freshKey).toBe(true)
    expect(sealed.wraps).toBe(3)
    expect(sealed.serviceReads).toBe(false)
  })

  it('records a receipt time and hands a receipt to the learner', () => {
    const sealed = sealSubmission({ teachers: 1 })
    expect(sealed.serviceRecordsReceiptTime).toBe(true)
    expect(sealed.receiptToLearner).toBe(true)
    expect(sealed.hiddenFromStaffUntilDeadline).toBe(true)
  })

  it('says plainly that a teacher device can open the answer early', () => {
    expect(sealSubmission({ teachers: 2 }).teacherDeviceCanOpenAnytime).toBe(true)
  })
})

describe('receipt', () => {
  it('carries the hash, the time and the assignment', () => {
    const made = receipt({ hash: 'abc123', receivedAt: T0, assignmentId: 'asg-1' })
    expect(made.hash).toBe('abc123')
    expect(made.receivedAt).toBe(T0)
    expect(made.assignmentId).toBe('asg-1')
    expect(made.signature).toBe('serviceSignature')
  })
})

describe('receiptCheck', () => {
  it('passes when the hash still matches', () => {
    const made = receipt({ hash: 'abc123', receivedAt: T0, assignmentId: 'asg-1' })
    const checked = receiptCheck({ receipt: made, hashNow: 'abc123' })
    expect(checked.valid).toBe(true)
    expect(checked.provesContent).toBe(false)
    expect(checked.holdsAnswerText).toBe(false)
  })

  it('fails when the ciphertext changed', () => {
    const made = receipt({ hash: 'abc123', receivedAt: T0, assignmentId: 'asg-1' })
    expect(receiptCheck({ receipt: made, hashNow: 'def456' }).valid).toBe(false)
  })

  it('stays showable to staff while proving nothing about the answer', () => {
    const made = receipt({ hash: 'abc123', receivedAt: T0, assignmentId: 'asg-1' })
    const checked = receiptCheck({ receipt: made, hashNow: 'abc123' })
    expect(checked.showableToStaff).toBe(true)
    expect(checked.provesContent).toBe(false)
  })
})

describe('openAtDeadline', () => {
  it('opens at the deadline and not before', () => {
    expect(openAtDeadline({ deadlineUtc: T0, serverNowUtc: T0, receivedAt: T0 - HOUR }).opens).toBe(
      true,
    )
    expect(
      openAtDeadline({ deadlineUtc: T0, serverNowUtc: T0 - 1, receivedAt: T0 - HOUR }).opens,
    ).toBe(false)
  })

  it('marks a late answer from the receipt time, not the open time', () => {
    const late = openAtDeadline({
      deadlineUtc: T0,
      serverNowUtc: T0 + HOUR,
      receivedAt: T0 + 1,
    })
    expect(late.opens).toBe(true)
    expect(late.lateMark).toBe(true)

    const onTime = openAtDeadline({
      deadlineUtc: T0,
      serverNowUtc: T0 + HOUR,
      receivedAt: T0,
    })
    expect(onTime.lateMark).toBe(false)
  })

  it('checks the server clock and logs who opened it', () => {
    const opened = openAtDeadline({ deadlineUtc: T0, serverNowUtc: T0, receivedAt: T0 })
    expect(opened.checksServerTime).toBe(true)
    expect(opened.loggedByCount).toBe(true)
  })
})

describe('replaceAnswer', () => {
  it('keeps the earlier ciphertext until the wait passes', () => {
    expect(replaceAnswer({ hoursSinceReplace: 0 }).earlierDestroyed).toBe(false)
    expect(replaceAnswer({ hoursSinceReplace: REPLACED_CIPHERTEXT_HOURS }).earlierDestroyed).toBe(
      true,
    )
  })

  it('opens only the newest while both receipts stay valid', () => {
    const replaced = replaceAnswer({ hoursSinceReplace: REPLACED_CIPHERTEXT_HOURS })
    expect(replaced.newCiphertext).toBe(true)
    expect(replaced.newReceipt).toBe(true)
    expect(replaced.onlyNewestOpened).toBe(true)
    expect(replaced.bothReceiptsValid).toBe(true)
  })
})

describe('severalTeachers', () => {
  it('counts one wrap per teacher', () => {
    expect(severalTeachers({ teacherIds: ['t1', 't2', 't3'], removed: [] }).wrapsPerTeacher).toBe(3)
  })

  it('drops a removed teacher and refuses them later', () => {
    const removed = severalTeachers({ teacherIds: ['t1', 't2', 't3'], removed: ['t2'] })
    expect(removed.wrapsPerTeacher).toBe(2)
    expect(removed.removedTeacherCannotOpenLater).toBe(true)
  })

  it('needs an existing teacher to add a later one', () => {
    const added = severalTeachers({ teacherIds: ['t1'], removed: [] })
    expect(added.laterTeacherNeedsExistingTeacher).toBe(true)
    expect(added.learnerSeesTeacherList).toBe(true)
  })
})

describe('sealedFile', () => {
  it('chunks a file by the chunk size', () => {
    const file = sealedFile({ bytes: 2.5 * MIB, chunksPresent: [0, 1, 2] })
    expect(file.chunkBytes).toBe(SEALED_CHUNK_BYTES)
    expect(file.chunks).toBe(3)
    expect(file.allowed).toBe(true)
  })

  it('counts a single chunk for an empty file', () => {
    expect(sealedFile({ bytes: 0, chunksPresent: [0] }).chunks).toBe(1)
  })

  it('refuses a file above the cap', () => {
    const big = sealedFile({ bytes: SEALED_CAP_BYTES + 1, chunksPresent: [] })
    expect(big.allowed).toBe(false)
    expect(sealedFile({ bytes: SEALED_CAP_BYTES, chunksPresent: [] }).allowed).toBe(true)
  })

  it('fails the check when a chunk is missing', () => {
    expect(sealedFile({ bytes: 2.5 * MIB, chunksPresent: [0, 1] }).missingChunkFailsCheck).toBe(
      true,
    )
    expect(sealedFile({ bytes: 2.5 * MIB, chunksPresent: [0, 1, 2] }).missingChunkFailsCheck).toBe(
      false,
    )
  })

  it('covers the chunk list in the receipt and leaves sizes visible', () => {
    const file = sealedFile({ bytes: 3 * MIB, chunksPresent: [0, 1, 2] })
    expect(file.receiptCoversChunkList).toBe(true)
    expect(file.sizesVisible).toBe(true)
  })
})

describe('afterDeadline', () => {
  it('rewraps to the staff key and ends the seal', () => {
    const after = afterDeadline()
    expect(after.rewrappedToStaffKey).toBe(true)
    expect(after.learnerKeepsCopy).toBe(true)
    expect(after.sealOutlastsDeadline).toBe(false)
  })

  it('keeps the seal record as one line in the history', () => {
    expect(afterDeadline().sealRecordStaysAsLine).toBe(true)
  })
})

describe('receipt type', () => {
  it('accepts a receipt built by hand', () => {
    const made: Receipt = {
      hash: 'abc123',
      receivedAt: T0,
      assignmentId: 'asg-1',
      signature: 'serviceSignature',
    }
    expect(receiptCheck({ receipt: made, hashNow: 'abc123' }).valid).toBe(true)
  })
})
