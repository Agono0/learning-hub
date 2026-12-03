/**
 * Reporting a wrong marked answer (spec 20.22 LMS-219).
 *
 * A learner can say that an item's marked answer is wrong. The report carries
 * the item, the bank version and the learner's answer, and it changes no mark
 * by itself. The owner of the bank receives it, even when the item is shared
 * across courses, and may accept it, which records a bank correction. An
 * accepted correction applies to new attempts, and to released marks only as
 * far as the released-marks rule allows. The learner hears the outcome once.
 *
 * Pure: the caller stores reports and corrections.
 */

export type ReportState = 'sent' | 'accepted' | 'declined'

export interface ItemReport {
  id: string
  itemId: string
  /** The bank version the learner answered, so a later fix does not rewrite it. */
  bankVersion: number
  learnerId: string
  answer: string
  state: ReportState
  at: number
}

export function report(input: {
  id: string
  itemId: string
  bankVersion: number
  learnerId: string
  answer: string
  at: number
}): ItemReport {
  return { ...input, state: 'sent' }
}

/** A report never moves a mark on its own. */
export function marksAfterReport(input: ItemReport): { changed: false; state: ReportState } {
  return { changed: false, state: input.state }
}

export interface Bank {
  ownerId: string
  itemIds: readonly string[]
}

/** A shared item routes to the bank owner, not to the course author. */
export function routedTo(itemId: string, banks: readonly Bank[]): string | null {
  return banks.find((bank) => bank.itemIds.includes(itemId))?.ownerId ?? null
}

export interface Correction {
  itemId: string
  correct: string
  at: number
  fromReportId: string
}

/** Accepting records a correction for new attempts; released marks follow their own rule. */
export function accept(input: {
  report: ItemReport
  correct: string
  at: number
  /** How many released marks the caller may re-mark; zero when the rule forbids it. */
  releasedRemarks: number
}): { report: ItemReport; correction: Correction; remarks: number } {
  return {
    report: { ...input.report, state: 'accepted' },
    correction: {
      itemId: input.report.itemId,
      correct: input.correct,
      at: input.at,
      fromReportId: input.report.id,
    },
    remarks: Math.max(0, input.releasedRemarks),
  }
}

/** The learner is told once, whatever the outcome. */
export function outcomeMessage(input: ItemReport): string {
  return input.state === 'accepted'
    ? 'Thank you. We checked this item and corrected its marked answer.'
    : 'Thank you. We checked this item and its marked answer stands.'
}
