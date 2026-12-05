/**
 * A receipt a learner can quote (spec LMS-092). Pure rules: what the receipt shows, who may read it
 * and what it says once the submission is gone. The reference itself is generated where the row is
 * written, so this file never invents one.
 */
import { isReference } from './submissions'

export interface Receipt {
  reference: string
  assignmentTitle: string
  submittedAt: number
  fileNames: string[]
  checksum: string
  late: boolean
  deletedAt?: number | null
}

/** The first eight characters of the checksum, which is what a receipt shows. */
export function checksumShort(checksum: string): string {
  return checksum.slice(0, 8)
}

/** A receipt is readable by the learner who submitted and by the course's teachers, nobody else. */
export function receiptReadableBy(
  viewer: { userId: string; teacherUserIds: string[] },
  submittedBy: string,
): boolean {
  return viewer.userId === submittedBy || viewer.teacherUserIds.includes(viewer.userId)
}

/** One line the learner can copy into a message: the facts they saw at submit time. */
export function receiptLine(receipt: Receipt): string {
  const parts = [
    receipt.reference,
    `submitted ${new Date(receipt.submittedAt).toISOString()}`,
    receipt.fileNames.length > 0 ? receipt.fileNames.join(', ') : 'text only',
    `checksum ${checksumShort(receipt.checksum)}`,
  ]
  if (receipt.late) parts.push('late')
  return parts.join(' · ')
}

/** A receipt for work removed under retention says so, with its date, instead of disappearing. */
export function deletedReceipt(receipt: Receipt): string {
  const at = receipt.deletedAt ?? receipt.submittedAt
  return `${receipt.reference} · deleted ${new Date(at).toISOString()}`
}

/** The reference is well formed and the receipt belongs to this learner or a teacher. */
export function receiptVisible(
  receipt: Receipt,
  viewer: { userId: string; teacherUserIds: string[] },
  submittedBy: string,
): boolean {
  return isReference(receipt.reference) && receiptReadableBy(viewer, submittedBy)
}
