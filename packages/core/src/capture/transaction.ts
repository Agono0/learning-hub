/**
 * CRL-002: a capture produces a complete item or nothing. Sanitize and store failures leave zero
 * items, an enrichment failure keeps the one item pending, and a failed attachment removes it
 * (spec 17.08).
 */
export const CAPTURE_STAGES = ['sanitize', 'store', 'enrich'] as const

export type CaptureStage = (typeof CAPTURE_STAGES)[number]

export interface StagedItem {
  id: string
  body: string
  attachments: number
  enrichment: 'done' | 'pending'
}

export interface TransactionOutcome {
  items: StagedItem[]
  failedStage: CaptureStage | null
  status: number
  template: string | null
}

/** The stage boundary. `failAt` names the stage that throws; the caller never sees a half item. */
export function captureTransaction(
  draft: StagedItem,
  failAt: CaptureStage | null,
): TransactionOutcome {
  if (failAt === 'enrich') {
    return {
      items: [{ ...draft, enrichment: 'pending' }],
      failedStage: 'enrich',
      status: 500,
      template: 'capture.reliability.stage.enrich',
    }
  }
  if (failAt !== null) {
    return {
      items: [],
      failedStage: failAt,
      status: 500,
      template: `capture.reliability.stage.${failAt}`,
    }
  }
  return {
    items: [{ ...draft, enrichment: 'done' }],
    failedStage: null,
    status: 201,
    template: null,
  }
}

/** Rule 3: an attachment that fails to store removes its item in the same transaction. */
export function attachmentFailure(): TransactionOutcome {
  return {
    items: [],
    failedStage: 'store',
    status: 500,
    template: 'capture.reliability.stage.store',
  }
}

export function itemCount(outcome: TransactionOutcome): number {
  return outcome.items.length
}
