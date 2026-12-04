/**
 * This file names the stage boundary; it does not run a transaction. The database owns the
 * transaction: `createCaptureWithRecord` and `mergeCaptureWithRecord` in
 * `packages/db/src/repos/capture-intake.ts` commit the item, its conversion loss columns and its
 * idempotency record together, and `/api/hud/capture` answers a failed write with the `store`
 * stage below. `captureTransaction` takes a `failAt` argument a production caller never passes, so
 * the route must not call it as a second, fake transaction. It stays as the readable description of
 * the three stages and the table the tests pin.
 *
 * CRL-002: a capture produces a complete item or nothing. Sanitize and store failures leave zero
 * items, an enrichment failure keeps the one item pending, and a failed attachment removes it
 * (spec 17.08).
 */
import type { CaptureFailureCode } from './failure-taxonomy'

export const CAPTURE_STAGES = ['sanitize', 'store', 'enrich'] as const

export type CaptureStage = (typeof CAPTURE_STAGES)[number]

/** CRL-006: the taxonomy code each failing stage answers with, and the status and template with it. */
export function failureForStage(stage: CaptureStage): {
  code: CaptureFailureCode
  status: number
  template: string
} {
  const code: Record<CaptureStage, CaptureFailureCode> = {
    sanitize: 'parse',
    store: 'storage',
    enrich: 'server',
  }
  return { code: code[stage], status: 500, template: `capture.reliability.stage.${stage}` }
}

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
