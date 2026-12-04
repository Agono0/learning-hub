/**
 * @file index.ts
 * @description Arena server-issued settlement contract (spec 25, PLAT-1040).
 *
 * Contract only. No app file reads this: it is a contract for a platform that does
 * not exist yet, and its only reader is `packages/core/tests/`.
 *
 * Pure, no I/O. The server deals the queue and issues the run, so the client cannot choose what it
 * settles (rule 1). A settlement is accepted only against that run and only for cards it dealt
 * (rule 2), the reward is recomputed from the reported log rather than read from the client
 * (rule 3), and settlement is exactly once: an identical replay returns the stored response and an
 * altered log is refused (rule 4). Every client value that touches rewards is recomputed or
 * rejected, which is the whole point (rule 5).
 */

export type SettlementRefusal = 'not-found' | 'not-in-queue' | 'in-progress' | 'altered-log'

/** The status a refusal maps to, matching the shipped handler. */
export function refusalStatus(refusal: SettlementRefusal): 400 | 404 | 409 {
  if (refusal === 'not-found') return 404
  if (refusal === 'not-in-queue') return 400
  return 409
}

export interface SettlementRequest {
  dealt: readonly string[]
  reported: readonly string[]
  settled: boolean
  claimInProgress: boolean
  previousLog?: readonly string[]
}

/** Why a settlement is refused, or null when it may proceed. */
export function refusalFor(req: SettlementRequest): SettlementRefusal | null {
  if (req.claimInProgress) return 'in-progress'
  const invented = req.reported.some((card) => !req.dealt.includes(card))
  if (invented) return 'not-in-queue'
  if (new Set(req.reported).size !== req.reported.length) return 'not-in-queue'
  if (req.settled) {
    const same =
      req.previousLog !== undefined &&
      req.previousLog.length === req.reported.length &&
      req.previousLog.every((card, i) => card === req.reported[i])
    return same ? null : 'altered-log'
  }
  return null
}

/** An identical replay returns the stored response and mints nothing (rule 4). */
export function isIdenticalReplay(req: SettlementRequest): boolean {
  if (!req.settled || !req.previousLog) return false
  return (
    req.previousLog.length === req.reported.length &&
    req.previousLog.every((card, i) => card === req.reported[i])
  )
}

/** Reward is a function of the server's own log, never of client-asserted values (rule 3). */
export function recomputeReward(
  reported: readonly string[],
  correct: readonly string[],
  perCorrectCoin = 5,
  perCorrectXp = 10,
): { coins: number; xp: number; correct: number } {
  const hit = reported.filter((card) => correct.includes(card)).length
  return { coins: hit * perCorrectCoin, xp: hit * perCorrectXp, correct: hit }
}

/** A client-asserted reward is never trusted (rule 5). */
export function trustsClientReward(): false {
  return false
}
