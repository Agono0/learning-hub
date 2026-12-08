/**
 * The scheduler config every surface grades and previews with: the account default, and the deck
 * override that wins over it.
 *
 * This resolution was written twice — in `review-service`'s prep step and in the arena route's own
 * `globalFsrsConfig` — and the two copies agree today, which is why nothing has gone wrong yet.
 * The risk is drift: the day one copy grows a per-call override and the other does not, an arena
 * preview and a settlement would disagree about the same card, and nothing would say so. Duplicated
 * with a drift risk, not a live bug.
 */
import { inArray } from 'drizzle-orm'
import { getDb, type LearningHubDB } from '../client'
import { decks, userSettings } from '../schema'

/** Retention used when the account has never chosen one. FSRS's own default. */
export const FSRS_DEFAULT_RETENTION = 0.9

export interface FsrsSchedulerConfig {
  desiredRetention: number
  fsrsWeights: readonly number[] | null
}

/** The account-level default, before any deck override. */
export function globalFsrsConfig(opts: { db?: LearningHubDB } = {}): FsrsSchedulerConfig {
  const db = opts.db ?? getDb()
  const settings = db
    .select({
      desiredRetention: userSettings.desiredRetention,
      fsrsWeights: userSettings.fsrsWeights,
    })
    .from(userSettings)
    .limit(1)
    .get()
  return {
    desiredRetention: settings?.desiredRetention ?? FSRS_DEFAULT_RETENTION,
    fsrsWeights: settings?.fsrsWeights ?? null,
  }
}

/** The decks' own overrides, keyed by deck id. A deck with no row is not in the map. */
export function deckFsrsConfigs(
  deckIds: number[],
  opts: { db?: LearningHubDB } = {},
): Map<number, FsrsSchedulerConfig> {
  if (deckIds.length === 0) return new Map()
  const db = opts.db ?? getDb()
  const rows = db
    .select({
      id: decks.id,
      desiredRetention: decks.desiredRetention,
      fsrsWeights: decks.fsrsWeights,
    })
    .from(decks)
    .where(inArray(decks.id, deckIds))
    .all()
  return new Map(rows.map((row) => [row.id, row as FsrsSchedulerConfig]))
}

/**
 * The config a card in `deckId` is graded and previewed with: the deck's override where it has one,
 * the account default otherwise. `override` is a caller-supplied value (a review payload may name
 * its own retention) and wins over both, which is why it is a separate argument and not folded in.
 */
export function resolveFsrsConfig(
  deckId: number | undefined,
  byDeck: Map<number, FsrsSchedulerConfig>,
  global: FsrsSchedulerConfig,
  override?: Partial<FsrsSchedulerConfig>,
): FsrsSchedulerConfig {
  const deck = deckId === undefined ? undefined : byDeck.get(deckId)
  return {
    desiredRetention:
      override?.desiredRetention ?? deck?.desiredRetention ?? global.desiredRetention,
    fsrsWeights:
      override?.fsrsWeights !== undefined
        ? override.fsrsWeights
        : (deck?.fsrsWeights ?? global.fsrsWeights),
  }
}
