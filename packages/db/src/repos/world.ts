/**
 * Repositories for Milestone 16:
 * - 3D Low-Poly World & Avatars
 * - Forest Plots (Planted trees from focus sessions)
 * - Cryptographic Study Coin Ledger
 * - Marketplace purchases and catalog
 * - World & Timer settings
 */
import { rowLimit } from '../limits'
import { and, desc, eq, gt, gte, inArray, lt, sql } from 'drizzle-orm'
import {
  computeLedgerSignature,
  DEFAULT_MARKET_CATALOG,
  GENESIS_LEDGER_HASH,
} from '@learning-hub/core/world'
import { getDb } from '../client'
import {
  forestPlots,
  revlog,
  revlogUndos,
  marketItems,
  studyCoinLedger,
  userAvatars,
  userWorldSettings,
  focusMintRefusals,
} from '../schema'
import { withTransaction, type Transaction } from '../transaction'
import { getOwnerActorId } from './owner-auth'

export interface UserAvatarRow {
  id: number
  userId: string
  characterId: string
  equippedHead: string | null
  equippedHand: string | null
  equippedCompanion: string | null
  equippedSkin: string
  unlockedCharacters: string[]
  unlockedItems: string[]
  unlockedTrees: string[]
  updatedAt: string
}

export function getUserAvatar(userId: string): UserAvatarRow {
  const db = getDb()
  let avatar = db.select().from(userAvatars).where(eq(userAvatars.userId, userId)).get()
  if (!avatar) {
    const now = new Date().toISOString()
    const [created] = db
      .insert(userAvatars)
      .values({
        userId,
        characterId: 'char_apprentice',
        equippedHead: null,
        equippedHand: null,
        equippedCompanion: null,
        equippedSkin: 'default',
        unlockedCharacters: ['char_apprentice'],
        unlockedItems: [],
        unlockedTrees: ['tree_oak', 'tree_pine'],
        updatedAt: now,
      })
      .returning()
      .all()
    avatar = created
  }
  return avatar!
}

export function updateUserAvatar(
  userId: string,
  patch: Partial<Omit<UserAvatarRow, 'id' | 'userId' | 'updatedAt'>>,
): UserAvatarRow {
  const db = getDb()
  getUserAvatar(userId) // ensure exists
  const [updated] = db
    .update(userAvatars)
    .set({
      ...patch,
      updatedAt: new Date().toISOString(),
    })
    .where(eq(userAvatars.userId, userId))
    .returning()
    .all()
  return updated!
}

export interface ForestPlotRow {
  id: number
  userId: string
  treeType: string
  growthStage: string
  posX: number
  posY: number
  posZ: number
  focusSessionId: string | null
  durationMinutes: number
  createdAt: string
}

export function getForestPlots(userId: string, limit = 50): ForestPlotRow[] {
  const db = getDb()
  return db
    .select()
    .from(forestPlots)
    .where(eq(forestPlots.userId, userId))
    .orderBy(desc(forestPlots.createdAt))
    .limit(rowLimit(limit))
    .all()
}

/**
 * Total plots for a user. The spiral placement route derives its index from
 * this count: reading the capped list instead made every tree past the
 * fiftieth reuse one index and overlap (ECO-605).
 */
export function countForestPlots(userId: string): number {
  const db = getDb()
  const [row] = db
    .select({ count: sql<number>`count(*)` })
    .from(forestPlots)
    .where(eq(forestPlots.userId, userId))
    .all()
  return Number(row?.count ?? 0)
}

export function addForestPlot(data: {
  userId: string
  treeType: string
  growthStage?: string
  posX?: number
  posY?: number
  posZ?: number
  focusSessionId?: string | null
  durationMinutes?: number
}): ForestPlotRow {
  const db = getDb()
  const [plot] = db
    .insert(forestPlots)
    .values({
      userId: data.userId,
      treeType: data.treeType,
      growthStage: data.growthStage ?? 'mature',
      posX: data.posX ?? 0,
      posY: data.posY ?? 0,
      posZ: data.posZ ?? 0,
      focusSessionId: data.focusSessionId ?? null,
      durationMinutes: data.durationMinutes ?? 25,
      createdAt: new Date().toISOString(),
    })
    .returning()
    .all()
  return plot!
}

export interface CoinLedgerRow {
  id: number
  userId: string
  amount: number
  balanceAfter: number
  reason: string
  referenceId: string | null
  signature: string
  createdAt: string
}

/**
 * The id the economy used before accounts existed.
 *
 * It is the install owner's closed bucket, not a learner's id. `worldUserId` still hands it to the
 * five economy tables that key the owner `'default'`; the ledger no longer writes there, see
 * `ledgerIdsFor`.
 */
export const LEGACY_LEDGER_ID = 'default'

/**
 * Every id this ledger identity's rows can live under: the actor's own id, plus the closed legacy
 * bucket when this actor is the install owner.
 *
 * The owner's ledger was written under `'default'` until this change, and those rows cannot be
 * re-keyed: `computeLedgerSignature` hashes `userId` into the row's signature, and `balanceAfter` is
 * a running total per id, so moving a row breaks that row's link and the balance of every later row
 * in the bucket. So the bucket is closed rather than moved: new rows are written under the actor id,
 * and every read for the owner covers both ids. The chain survives the join because a row links to
 * the previous row's *signature*, whatever id that row carried, so the first row under the new id
 * names the legacy head as its previous link and the history verifies as one list.
 */
export function ledgerIdsFor(userId: string): string[] {
  const owner = getOwnerActorId()
  if (owner === null) return [userId]
  // The legacy bucket and the owner's actor id are two halves of one identity, so either one asks
  // for both. Every other id is a learner's own ledger and never sees this bucket.
  if (userId === LEGACY_LEDGER_ID || userId === owner) return [owner, LEGACY_LEDGER_ID]
  return [userId]
}

/**
 * The id a new ledger row is written under.
 *
 * Callers still hand the repositories `worldUserId(principal)`, which is the closed legacy bucket for
 * the install owner. The ledger maps that forward: the owner's new rows carry the owner's actor id,
 * so the bucket stops growing. Only the ledger does this - the avatar, plot, arena-run, journal and
 * settings tables still key the owner `'default'`, and moving them is a separate change with its own
 * reads to union.
 *
 * A minted row's link is an HMAC over the row's `userId`, so a caller that computes a link must
 * compute it with this id, not with the one it passed in.
 */
export function ledgerWriteId(userId: string): string {
  if (userId !== LEGACY_LEDGER_ID) return userId
  return getOwnerActorId() ?? LEGACY_LEDGER_ID
}

export function getCoinBalance(userId: string): number {
  const db = getDb()
  const latest = db
    .select()
    .from(studyCoinLedger)
    .where(inArray(studyCoinLedger.userId, ledgerIdsFor(userId)))
    .orderBy(desc(studyCoinLedger.id))
    .limit(1)
    .get()
  return latest ? latest.balanceAfter : 0
}

/** How long after a review its coin can still be claimed. */
export const REVIEW_CLAIM_WINDOW_MS = 10 * 60_000

export type PayableReview =
  | {
      ok: true
      rating: number
      timeMs: number
      referenceId: string
      workspaceId: string
      cardId: number
      reviewedAt: string
    }
  | { ok: false; reason: string }

/**
 * Ties a review coin to a real review row (spec 07/MKT-39201): the row must
 * exist for that card, not be undone, be recent, and not have paid before. The
 * rating and the time come from the row, not from the caller. The ledger
 * reference is the review id, so one review points to one ledger row.
 */
export function resolvePayableReview(
  revlogId: number | undefined,
  cardId: number,
  userId: string,
  now = Date.now(),
  opts: { workspaceId?: string | null } = {},
): PayableReview {
  if (!revlogId) return { ok: false, reason: 'No review to pay for' }
  const db = getDb()
  const row = db.select().from(revlog).where(eq(revlog.id, revlogId)).get()
  if (!row || row.cardId !== cardId) return { ok: false, reason: 'No such review for this card' }
  // The review belongs to the workspace whose deck the card sits in: the review service writes
  // `revlog.workspaceId` from the card's deck, so a caller cannot steer it. A null workspace is the
  // install's own shared pool rather than a tenant, so it is admitted - refusing it would stop a
  // workspace-pinned learner being paid for every review of an install-deck card. A named workspace
  // that is not the caller's is answered exactly like a review that is not there (#2421).
  if (
    opts.workspaceId !== undefined &&
    row.workspaceId !== null &&
    row.workspaceId !== opts.workspaceId
  ) {
    return { ok: false, reason: 'No such review for this card' }
  }
  const undone = db.select().from(revlogUndos).where(eq(revlogUndos.revlogId, revlogId)).get()
  if (undone) return { ok: false, reason: 'That review was undone' }
  if (now - row.id > REVIEW_CLAIM_WINDOW_MS || row.id > now + 60_000) {
    return { ok: false, reason: 'That review is too old to pay' }
  }
  const referenceId = `review_${revlogId}`
  const paid = db
    .select({ id: studyCoinLedger.id })
    .from(studyCoinLedger)
    .where(
      and(
        inArray(studyCoinLedger.userId, ledgerIdsFor(userId)),
        eq(studyCoinLedger.referenceId, referenceId),
      ),
    )
    .get()
  if (paid) return { ok: false, reason: 'That review already paid' }
  return {
    ok: true,
    rating: row.rating,
    timeMs: row.timeMs,
    referenceId,
    workspaceId: row.workspaceId ?? '',
    cardId: row.cardId,
    reviewedAt: row.reviewedAt,
  }
}

export function getRecentCoinEarnings5m(userId: string): number {
  const db = getDb()
  const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000).toISOString()
  const rows = db
    .select({ amount: studyCoinLedger.amount })
    .from(studyCoinLedger)
    .where(
      and(
        inArray(studyCoinLedger.userId, ledgerIdsFor(userId)),
        gte(studyCoinLedger.createdAt, fiveMinutesAgo),
        eq(studyCoinLedger.reason, 'verified_review'),
        gt(studyCoinLedger.amount, 0),
      ),
    )
    .all()
  return rows.reduce((acc, r) => acc + r.amount, 0)
}

export function getCoinTransactions(userId: string, limit = 20, offset = 0): CoinLedgerRow[] {
  const db = getDb()
  // Same guard shape as rowLimit: a non-finite or negative offset (forwarded
  // query-string input) must never reach SQLite.
  const safeOffset =
    typeof offset === 'number' && Number.isFinite(offset) && offset > 0 ? Math.floor(offset) : 0
  return db
    .select()
    .from(studyCoinLedger)
    .where(inArray(studyCoinLedger.userId, ledgerIdsFor(userId)))
    .orderBy(desc(studyCoinLedger.id))
    .limit(rowLimit(limit))
    .offset(safeOffset)
    .all()
}

/** The closed list of ledger reasons (spec 07/MKT-39203). A test keeps it equal to the core schema. */
export const COIN_REASONS = [
  'verified_review',
  'verified_focus_block',
  'market_purchase',
  'daily_study_goal',
  'welcome_bonus',
  'arena_session',
  'study_quest_reward',
] as const

export function recordCoinTransaction(data: {
  userId: string
  amount: number
  reason: string
  referenceId?: string | null
  /** A link the caller computed over server-held fields; the row keeps the bare hash when omitted. */
  link?: string
}): CoinLedgerRow {
  return withTransaction((tx) => recordCoinTransactionInTx(tx, data))
}

/**
 * The ledger insert above, for callers that already hold a transaction
 * (e.g. executeBatchReview's afterReviews hook) and need the coin mint to
 * commit or roll back atomically with their other writes.
 */
export function recordCoinTransactionInTx(
  db: Transaction,
  data: {
    userId: string
    amount: number
    reason: string
    referenceId?: string | null
    /** A link the caller computed over server-held fields; the row keeps the bare hash when omitted. */
    link?: string
  },
): CoinLedgerRow {
  if (!(COIN_REASONS as readonly string[]).includes(data.reason)) {
    throw new Error(`Unknown coin reason ${data.reason}`)
  }
  const userId = data.userId
  // The row is written under the ledger's forward id; reads below and at every call site union both.
  const writeId = ledgerWriteId(userId)
  {
    const latest = db
      .select()
      .from(studyCoinLedger)
      .where(inArray(studyCoinLedger.userId, ledgerIdsFor(userId)))
      .orderBy(desc(studyCoinLedger.id))
      .limit(1)
      .get()

    const currentBalance = latest ? latest.balanceAfter : 0
    const newBalance = currentBalance + data.amount

    if (newBalance < 0) {
      throw new InsufficientCoinsError(currentBalance, Math.abs(data.amount))
    }

    const prevSig = latest ? latest.signature : GENESIS_LEDGER_HASH
    const now = new Date().toISOString()
    const payload = {
      userId: writeId,
      amount: data.amount,
      balanceAfter: newBalance,
      reason: data.reason,
      referenceId: data.referenceId ?? null,
      createdAt: now,
    }
    const signature = data.link ?? computeLedgerSignature(prevSig, payload)

    const [tx] = db
      .insert(studyCoinLedger)
      .values({
        userId: writeId,
        amount: data.amount,
        balanceAfter: newBalance,
        reason: data.reason,
        referenceId: data.referenceId ?? null,
        signature,
        createdAt: now,
      })
      .returning()
      .all()

    return tx!
  }
}

export interface MarketItemRow {
  id: string
  category: string
  name: string
  description: string
  priceCoins: number
  rarity: string
  previewProps: Record<string, unknown> | null
  isDefault: boolean
}

export function getMarketCatalog(): MarketItemRow[] {
  const db = getDb()
  const rows = db.select().from(marketItems).all()
  if (rows.length === 0) {
    return DEFAULT_MARKET_CATALOG.map((i) => ({
      id: i.id,
      category: i.category,
      name: i.name,
      description: i.description,
      priceCoins: i.priceCoins,
      rarity: i.rarity,
      previewProps: (i.previewProps as Record<string, unknown>) ?? null,
      isDefault: i.isDefault ?? false,
    }))
  }
  return rows.map((r) => ({
    ...r,
    previewProps: r.previewProps ?? null,
    isDefault: Boolean(r.isDefault),
  }))
}

/** Categories whose purchase unlocks something; any other is refused before a charge. */
export const PURCHASABLE_CATEGORIES = ['character', 'tree', 'accessory', 'companion', 'decor']

/**
 * The three refusals a purchase can raise before any coin moves. Typed so a
 * route answers 404 or 409 instead of letting a bare `Error` become a 500, the
 * way the refund path already reports `ItemNotPurchasedError` and
 * `ItemAlreadyRefundedError`. The message text is unchanged: the CLI and MCP
 * callers print it.
 */
export class MarketItemNotFoundError extends Error {
  constructor(readonly itemId: string) {
    super(`Market item ${itemId} not found`)
    this.name = 'MarketItemNotFoundError'
  }
}

/** Why an item in the catalogue cannot be bought. */
export type NotPurchasableReason = 'timer_theme' | 'category' | 'default_or_price'

export class ItemNotPurchasableError extends Error {
  constructor(
    readonly itemId: string,
    readonly itemName: string,
    readonly reason: NotPurchasableReason,
  ) {
    super(
      reason === 'category'
        ? `Item ${itemName} cannot be purchased yet`
        : `Item ${itemName} cannot be purchased`,
    )
    this.name = 'ItemNotPurchasableError'
  }
}

export class ItemAlreadyUnlockedError extends Error {
  constructor(
    readonly itemId: string,
    readonly itemName: string,
  ) {
    super(`Item ${itemName} is already unlocked`)
    this.name = 'ItemAlreadyUnlockedError'
  }
}

/** A purchase the balance cannot cover. The numbers travel as data, so no screen parses the text. */
export class InsufficientCoinsError extends Error {
  readonly shortfall: number
  constructor(
    readonly balance: number,
    readonly required: number,
  ) {
    super(`Insufficient study coins (balance: ${balance}, required: ${required})`)
    this.name = 'InsufficientCoinsError'
    this.shortfall = required - balance
  }
}

export function purchaseMarketItem(
  itemId: string,
  userId: string,
): { avatar: UserAvatarRow; transaction: CoinLedgerRow } {
  const catalog = getMarketCatalog()
  const item = catalog.find((i) => i.id === itemId)
  if (!item) {
    throw new MarketItemNotFoundError(itemId)
  }

  // Timer themes ship as free defaults — they are never purchased.
  if (item.category === 'timer_theme') {
    throw new ItemNotPurchasableError(item.id, item.name, 'timer_theme')
  }

  // Refuse before any ledger row exists (spec 07/MKT-38700, MKT-38703): a
  // category with no unlock list, a default item, or a price that is not a
  // whole number above zero (a negative price would add coins).
  if (!PURCHASABLE_CATEGORIES.includes(item.category)) {
    throw new ItemNotPurchasableError(item.id, item.name, 'category')
  }
  if (item.isDefault || !Number.isInteger(item.priceCoins) || item.priceCoins <= 0) {
    throw new ItemNotPurchasableError(item.id, item.name, 'default_or_price')
  }

  return withTransaction((db) => {
    // The avatar is read and the owned check runs inside the write lock, so two presses
    // charge once (spec 07/MKT-38701).
    const avatar = getUserAvatar(userId)
    if (
      (item.category === 'character' && avatar.unlockedCharacters.includes(itemId)) ||
      (item.category === 'tree' && avatar.unlockedTrees.includes(itemId)) ||
      (['accessory', 'companion', 'decor'].includes(item.category) &&
        avatar.unlockedItems.includes(itemId))
    ) {
      throw new ItemAlreadyUnlockedError(item.id, item.name)
    }

    // Deduct coins
    const tx = recordCoinTransaction({
      userId,
      amount: -item.priceCoins,
      reason: 'market_purchase',
      referenceId: itemId,
    })

    // Update avatar unlocked arrays. Accessories, companions and decor all live
    // in `unlocked_items`; only characters and tree species get dedicated arrays.
    const unlockedChars = [...avatar.unlockedCharacters]
    const unlockedAccessories = [...avatar.unlockedItems]
    const unlockedTreeSpecies = [...avatar.unlockedTrees]

    if (item.category === 'character' && !unlockedChars.includes(itemId)) {
      unlockedChars.push(itemId)
    } else if (
      ['accessory', 'companion', 'decor'].includes(item.category) &&
      !unlockedAccessories.includes(itemId)
    ) {
      unlockedAccessories.push(itemId)
    } else if (item.category === 'tree' && !unlockedTreeSpecies.includes(itemId)) {
      unlockedTreeSpecies.push(itemId)
    }

    const [updatedAvatar] = db
      .update(userAvatars)
      .set({
        unlockedCharacters: unlockedChars,
        unlockedItems: unlockedAccessories,
        unlockedTrees: unlockedTreeSpecies,
        updatedAt: new Date().toISOString(),
      })
      .where(eq(userAvatars.userId, userId))
      .returning()
      .all()

    return {
      avatar: updatedAvatar!,
      transaction: tx,
    }
  })
}

/**
 * One-shot coin entries (spec 30/ECO-407). The ledger reference is the
 * idempotency key: a second call with the same reason and reference returns
 * the row already on the ledger and mints nothing, so replaying a focus
 * session or a day never pays twice.
 */
export interface RecordCoinTransactionOnceResult {
  applied: boolean
  alreadyApplied: boolean
  transaction: CoinLedgerRow
  balance: number
}

export function recordCoinTransactionOnce(data: {
  userId: string
  amount: number
  reason: string
  referenceId: string
  /** A link the caller computed over server-held fields; the row keeps the bare hash when omitted. */
  link?: string
}): RecordCoinTransactionOnceResult {
  const userId = data.userId
  const referenceId = (data.referenceId ?? '').trim()
  if (!referenceId) throw new Error('A one-shot coin entry needs a reference id')
  if (!Number.isInteger(data.amount) || data.amount <= 0) {
    throw new Error('A one-shot coin entry must be a positive whole amount')
  }
  return withTransaction((db) => {
    const prior = db
      .select()
      .from(studyCoinLedger)
      .where(
        and(
          inArray(studyCoinLedger.userId, ledgerIdsFor(userId)),
          eq(studyCoinLedger.reason, data.reason),
          eq(studyCoinLedger.referenceId, referenceId),
        ),
      )
      .orderBy(desc(studyCoinLedger.id))
      .limit(1)
      .get()
    if (prior) {
      return {
        applied: false,
        alreadyApplied: true,
        transaction: prior,
        balance: prior.balanceAfter,
      }
    }
    const transaction = recordCoinTransactionInTx(db, {
      userId,
      amount: data.amount,
      reason: data.reason,
      referenceId,
      ...(data.link === undefined ? {} : { link: data.link }),
    })
    return { applied: true, alreadyApplied: false, transaction, balance: transaction.balanceAfter }
  })
}

/**
 * The signature of an actor's newest ledger row, or the genesis link when it has none.
 *
 * A mint binds the previous link into its own, so it reads this immediately before it writes; the
 * transaction that appends the row reads it again, which is what makes a link unforgeable in place.
 */
export function getLatestLedgerLink(userId: string): string {
  const latest = getDb()
    .select()
    .from(studyCoinLedger)
    .where(inArray(studyCoinLedger.userId, ledgerIdsFor(userId)))
    .orderBy(desc(studyCoinLedger.id))
    .limit(1)
    .get()
  return latest ? latest.signature : GENESIS_LEDGER_HASH
}

/**
 * Record a refused focus mint (spec 30/ECO-407).
 *
 * A refusal is a security event, not a ledger entry: it names the session, the actor that asked and the
 * reason, and it changes no balance. "How many times was this session refused" is the first question
 * anyone asks of this table, so the session id is indexed.
 */
export function recordFocusMintRefusal(data: {
  actorId: string
  sessionId: string
  reason: string
}): void {
  getDb()
    .insert(focusMintRefusals)
    .values({
      actorId: data.actorId,
      sessionId: data.sessionId,
      reason: data.reason,
      createdAt: new Date().toISOString(),
    })
    .run()
}

/**
 * Refund and reversal (spec 30/ECO-509). The ledger stays append-only: a refund
 * posts a new opposite entry, and no row is ever updated or deleted. The
 * idempotency key is carried in the reference, so repeating a key reports
 * `alreadyApplied` and mints nothing; a second key for the same item is refused
 * rather than paying the same purchase twice. The unlock is revoked in the same
 * transaction that appends the entry.
 */
export const REFUND_REFERENCE_MARKER = '#refund#'

export class ItemNotPurchasedError extends Error {
  constructor(public readonly itemId: string) {
    super(`Item ${itemId} has no purchase to refund`)
    this.name = 'ItemNotPurchasedError'
  }
}

export class ItemAlreadyRefundedError extends Error {
  constructor(public readonly itemId: string) {
    super(`Item ${itemId} was already refunded`)
    this.name = 'ItemAlreadyRefundedError'
  }
}

export function refundReferenceId(itemId: string, idempotencyKey: string): string {
  return `${itemId}${REFUND_REFERENCE_MARKER}${idempotencyKey.trim()}`
}

export function isRefundReference(referenceId: string | null | undefined): boolean {
  return typeof referenceId === 'string' && referenceId.includes(REFUND_REFERENCE_MARKER)
}

export interface RefundMarketPurchaseResult {
  itemId: string
  amount: number
  applied: boolean
  alreadyApplied: boolean
  balance: number
  transaction: CoinLedgerRow
  avatar: UserAvatarRow
}

export function refundMarketPurchase(
  itemId: string,
  // Required, not defaulted. A refund posts a ledger row, and `?? 'default'` meant a caller that
  // forgot the argument refunded the install owner's purchase instead of failing to compile.
  options: { idempotencyKey: string; userId: string },
): RefundMarketPurchaseResult {
  const userId = options.userId
  const key = (options.idempotencyKey ?? '').trim()
  if (!key) throw new Error('A refund needs an idempotency key')
  const referenceId = refundReferenceId(itemId, key)

  return withTransaction((db) => {
    const prior = db
      .select()
      .from(studyCoinLedger)
      .where(
        and(
          inArray(studyCoinLedger.userId, ledgerIdsFor(userId)),
          eq(studyCoinLedger.reason, 'market_purchase'),
          eq(studyCoinLedger.referenceId, referenceId),
        ),
      )
      .orderBy(desc(studyCoinLedger.id))
      .limit(1)
      .get()
    if (prior) {
      return {
        itemId,
        amount: prior.amount,
        applied: false,
        alreadyApplied: true,
        balance: prior.balanceAfter,
        transaction: prior,
        avatar: getUserAvatar(userId),
      }
    }

    const otherRefund = db
      .select()
      .from(studyCoinLedger)
      .where(
        and(
          inArray(studyCoinLedger.userId, ledgerIdsFor(userId)),
          eq(studyCoinLedger.reason, 'market_purchase'),
          sql`${studyCoinLedger.referenceId} LIKE ${`${itemId}${REFUND_REFERENCE_MARKER}%`}`,
        ),
      )
      .limit(1)
      .get()
    if (otherRefund) throw new ItemAlreadyRefundedError(itemId)

    const purchase = db
      .select()
      .from(studyCoinLedger)
      .where(
        and(
          inArray(studyCoinLedger.userId, ledgerIdsFor(userId)),
          eq(studyCoinLedger.reason, 'market_purchase'),
          eq(studyCoinLedger.referenceId, itemId),
          lt(studyCoinLedger.amount, 0),
        ),
      )
      .orderBy(desc(studyCoinLedger.id))
      .limit(1)
      .get()
    if (!purchase) throw new ItemNotPurchasedError(itemId)

    const avatar = getUserAvatar(userId)
    const owned =
      avatar.unlockedCharacters.includes(itemId) ||
      avatar.unlockedTrees.includes(itemId) ||
      avatar.unlockedItems.includes(itemId)
    if (!owned) throw new ItemNotPurchasedError(itemId)

    // The refund returns exactly what the purchase charged, read from the
    // ledger row rather than from today's catalog price.
    const amount = Math.abs(purchase.amount)
    const transaction = recordCoinTransactionInTx(db, {
      userId,
      amount,
      reason: 'market_purchase',
      referenceId,
    })

    const [updatedAvatar] = db
      .update(userAvatars)
      .set({
        unlockedCharacters: avatar.unlockedCharacters.filter((id) => id !== itemId),
        unlockedItems: avatar.unlockedItems.filter((id) => id !== itemId),
        unlockedTrees: avatar.unlockedTrees.filter((id) => id !== itemId),
        updatedAt: new Date().toISOString(),
      })
      .where(eq(userAvatars.userId, userId))
      .returning()
      .all()

    return {
      itemId,
      amount,
      applied: true,
      alreadyApplied: false,
      balance: transaction.balanceAfter,
      transaction,
      avatar: updatedAvatar!,
    }
  })
}

/**
 * Daily study goal (spec 30/ECO-302). The `daily_study_goal` reason had no
 * writer. The goal pays a fixed amount once per day key, and only when the day
 * really holds enough verified reviews — the count comes from `revlog`, never
 * from the caller.
 */
export const DAILY_STUDY_GOAL_COINS = 20
export const DAILY_STUDY_GOAL_REVIEWS = 20

export type DailyStudyGoalResult =
  | ({ dateKey: string; reviewsToday: number } & RecordCoinTransactionOnceResult)
  | { dateKey: string; reviewsToday: number; applied: false; alreadyApplied: false; unmet: true }

export function claimDailyStudyGoal(dateKey: string, userId: string): DailyStudyGoalResult {
  const day = (dateKey ?? '').trim()
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) {
    throw new Error('A daily study goal needs a YYYY-MM-DD day key')
  }
  const startMs = Date.parse(`${day}T00:00:00Z`)
  if (Number.isNaN(startMs)) throw new Error(`Unknown day ${day}`)
  const endMs = startMs + 24 * 60 * 60 * 1000

  const db = getDb()
  const rows = db
    .select({ id: revlog.id })
    .from(revlog)
    .where(and(gt(revlog.id, startMs - 1), lt(revlog.id, endMs)))
    .all()
  const reviewsToday = rows.length

  if (reviewsToday < DAILY_STUDY_GOAL_REVIEWS) {
    return { dateKey: day, reviewsToday, applied: false, alreadyApplied: false, unmet: true }
  }

  return {
    dateKey: day,
    reviewsToday,
    ...recordCoinTransactionOnce({
      userId,
      amount: DAILY_STUDY_GOAL_COINS,
      reason: 'daily_study_goal',
      referenceId: `daily_study_goal:${day}`,
    }),
  }
}

/**
 * Forest growth stages (spec 31/ECO-603). The `withered` stage was declared in
 * the schema but nothing ever wrote it, so a plot sat on its insert default for
 * ever. A plot grows with its age, and the whole forest withers once the user
 * has planted nothing for a long while, which is the only idle signal the plot
 * rows carry. `sweepForestPlotStages` is the writer and is idempotent.
 */
export const FOREST_GROWING_AFTER_DAYS = 1
export const FOREST_MATURE_AFTER_DAYS = 7
export const FOREST_WITHER_IDLE_DAYS = 14

export function forestStageFor(
  ageDays: number,
  idleDays: number,
): 'sapling' | 'growing' | 'mature' | 'withered' {
  if (idleDays >= FOREST_WITHER_IDLE_DAYS) return 'withered'
  if (ageDays >= FOREST_MATURE_AFTER_DAYS) return 'mature'
  if (ageDays >= FOREST_GROWING_AFTER_DAYS) return 'growing'
  return 'sapling'
}

export interface ForestStageSweepResult {
  checked: number
  changed: number
  withered: number
}

export function sweepForestPlotStages(
  userId: string,
  now: Date = new Date(),
): ForestStageSweepResult {
  const db = getDb()
  const plots = db.select().from(forestPlots).where(eq(forestPlots.userId, userId)).all()
  if (!plots.length) return { checked: 0, changed: 0, withered: 0 }

  const DAY = 86_400_000
  const newest = plots.reduce(
    (max, plot) => Math.max(max, Date.parse(plot.createdAt)),
    Number.NEGATIVE_INFINITY,
  )
  const idleDays = (now.getTime() - newest) / DAY
  let changed = 0
  let withered = 0

  for (const plot of plots) {
    const ageDays = (now.getTime() - Date.parse(plot.createdAt)) / DAY
    const stage = forestStageFor(ageDays, idleDays)
    if (stage === 'withered') withered += 1
    if (stage === plot.growthStage) continue
    db.update(forestPlots).set({ growthStage: stage }).where(eq(forestPlots.id, plot.id)).run()
    changed += 1
  }

  return { checked: plots.length, changed, withered }
}

export interface WorldSettingsRow {
  userId: string
  viewMode: string
  timerTheme: string
  integrationMode: string
  soundscape: string
  lowPolyQuality: string
  calmSky: boolean
  treeTint: string
  updatedAt: string
}

export function getWorldSettings(userId: string): WorldSettingsRow {
  const db = getDb()
  let settings = db
    .select()
    .from(userWorldSettings)
    .where(eq(userWorldSettings.userId, userId))
    .get()
  if (!settings) {
    const now = new Date().toISOString()
    const [created] = db
      .insert(userWorldSettings)
      .values({
        userId,
        viewMode: 'hybrid',
        timerTheme: 'tree',
        integrationMode: 'dedicated',
        soundscape: 'none',
        lowPolyQuality: 'high',
        updatedAt: now,
      })
      .returning()
      .all()
    settings = created
  }
  return settings!
}

export function updateWorldSettings(
  userId: string,
  patch: Partial<Omit<WorldSettingsRow, 'userId' | 'updatedAt'>>,
): WorldSettingsRow {
  const db = getDb()
  getWorldSettings(userId) // ensure exists
  const [updated] = db
    .update(userWorldSettings)
    .set({
      ...patch,
      updatedAt: new Date().toISOString(),
    })
    .where(eq(userWorldSettings.userId, userId))
    .returning()
    .all()
  return updated!
}
