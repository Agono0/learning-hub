/**
 * Answers sealed until a deadline (spec 27.28, ENC-1260..1267).
 *
 * A sealed answer is encrypted on the learner's device to a fresh key wrapped
 * to each teacher, and the service holds ciphertext and a receipt until the
 * deadline. The seal is a rule of the app: a teacher with the key could read it
 * early, and the limits say so. Nothing here encrypts, hashes or signs: callers
 * supply wraps, hashes and times.
 */

export const SEALED_CHUNK_BYTES = 1024 * 1024
export const SEALED_CAP_BYTES = 200 * 1024 * 1024
export const REPLACED_CIPHERTEXT_HOURS = 24

export const SEALED_LIMITS = [
  'aSealCannotStopATeacherWithTheKeyReadingEarly',
  'aSealCannotProveWhatAnAnswerMeans',
  'aSealCannotMakeServerTimeHonest',
  'aSealCannotHideSizes',
  'aSealCannotStopCopyingAfterOpening',
  'aSealCannotOutlastTheDeadline',
] as const

export function sealedLimits(): readonly string[] {
  return SEALED_LIMITS
}

/** ENC-1260: the answer is encrypted to the teachers and the service holds ciphertext. */
export function sealSubmission(input: { teachers: number }): {
  freshKey: true
  wraps: number
  serviceReads: false
  serviceRecordsReceiptTime: true
  teacherDeviceCanOpenAnytime: true
  hiddenFromStaffUntilDeadline: true
  receiptToLearner: true
} {
  return {
    freshKey: true,
    wraps: input.teachers,
    serviceReads: false,
    serviceRecordsReceiptTime: true,
    teacherDeviceCanOpenAnytime: true,
    hiddenFromStaffUntilDeadline: true,
    receiptToLearner: true,
  }
}

/** ENC-1261: a receipt proves a ciphertext was received at a time, not what it holds. */
export type Receipt = { hash: string; receivedAt: number; assignmentId: string; signature: string }

export function receipt(input: {
  hash: string
  receivedAt: number
  assignmentId: string
}): Receipt {
  return {
    hash: input.hash,
    receivedAt: input.receivedAt,
    assignmentId: input.assignmentId,
    signature: 'serviceSignature',
  }
}

export function receiptCheck(input: { receipt: Receipt; hashNow: string }): {
  valid: boolean
  provesContent: false
  holdsAnswerText: false
  showableToStaff: true
} {
  return {
    valid: input.receipt.hash === input.hashNow,
    provesContent: false,
    holdsAnswerText: false,
    showableToStaff: true,
  }
}

/** ENC-1262: opening at the deadline, with a late mark from the receipt time. */
export function openAtDeadline(input: {
  deadlineUtc: number
  serverNowUtc: number
  receivedAt: number
}): {
  opens: boolean
  lateMark: boolean
  checksServerTime: true
  loggedByCount: true
} {
  return {
    opens: input.serverNowUtc >= input.deadlineUtc,
    lateMark: input.receivedAt > input.deadlineUtc,
    checksServerTime: true,
    loggedByCount: true,
  }
}

/** ENC-1263: a replacement makes a new ciphertext and receipt, and the older one goes. */
export function replaceAnswer(input: { hoursSinceReplace: number }): {
  newCiphertext: true
  newReceipt: true
  earlierDestroyed: boolean
  onlyNewestOpened: true
  bothReceiptsValid: true
} {
  return {
    newCiphertext: true,
    newReceipt: true,
    earlierDestroyed: input.hoursSinceReplace >= REPLACED_CIPHERTEXT_HOURS,
    onlyNewestOpened: true,
    bothReceiptsValid: true,
  }
}

/** ENC-1264: several teachers, each with their own wrap. */
export function severalTeachers(input: {
  teacherIds: readonly string[]
  removed: readonly string[]
}): {
  wrapsPerTeacher: number
  removedTeacherCannotOpenLater: true
  laterTeacherNeedsExistingTeacher: true
  learnerSeesTeacherList: true
} {
  return {
    wrapsPerTeacher: input.teacherIds.filter((id) => !input.removed.includes(id)).length,
    removedTeacherCannotOpenLater: true,
    laterTeacherNeedsExistingTeacher: true,
    learnerSeesTeacherList: true,
  }
}

/** ENC-1265: a sealed file is chunked and the receipt covers the chunk list. */
export function sealedFile(input: { bytes: number; chunksPresent: readonly number[] }): {
  allowed: boolean
  chunks: number
  chunkBytes: number
  receiptCoversChunkList: true
  missingChunkFailsCheck: boolean
  sizesVisible: true
} {
  const chunks = Math.max(1, Math.ceil(input.bytes / SEALED_CHUNK_BYTES))
  const missing = chunks - new Set(input.chunksPresent).size
  return {
    allowed: input.bytes <= SEALED_CAP_BYTES,
    chunks,
    chunkBytes: SEALED_CHUNK_BYTES,
    receiptCoversChunkList: true,
    missingChunkFailsCheck: missing > 0,
    sizesVisible: true,
  }
}

/** ENC-1266: after the deadline the answer becomes a normal item and the seal ends. */
export function afterDeadline(): {
  rewrappedToStaffKey: true
  learnerKeepsCopy: true
  sealRecordStaysAsLine: true
  sealOutlastsDeadline: false
} {
  return {
    rewrappedToStaffKey: true,
    learnerKeepsCopy: true,
    sealRecordStaysAsLine: true,
    sealOutlastsDeadline: false,
  }
}
