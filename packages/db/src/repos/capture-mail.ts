/**
 * Capture mail storage (migration 619, spec 17.04 EML-001..004, 17.12 WFD-007, WFD-008).
 *
 * The receiver route makes every decision; this file is the rows behind those decisions and holds
 * no rule of its own:
 *
 * - `addressByLocalPart` is the credential lookup: a random local part resolves to an address, or
 *   to nothing;
 * - `seenMessage` / `recordMessage` are the duplicate key (address, message id) and the usage the
 *   limits count;
 * - `hold` and the held list are mail over a limit, kept apart from `quick_captures` so a held
 *   message is never counted as a capture;
 * - `rules`, `addRule` and `removeRule` are the allow and block list;
 * - `recordEvent` and `eventsSince` are what was refused, for the repeated abuse report.
 *
 * Every window (`mailLimit`, `resetAtLocalMidnight`) and every sender decision (`senderDecision`,
 * `blockedSender`) stays in `@learning-hub/core/capture/*`; this file answers with counts.
 */
import { and, asc, desc, eq, gte, isNull, sql } from 'drizzle-orm'
import { resetAtLocalMidnight, type MailUsage } from '@learning-hub/core/capture/mail-limits'
import { getDb, type LearningHubDB } from '../client'
import {
  decks,
  quickCaptures,
  captureMailAddresses,
  captureMailEvents,
  captureMailHeld,
  captureMailMessages,
  captureMailRules,
  type CaptureMailAddressRow,
  type CaptureMailHeldRow,
} from '../schema'

type Opts = { db?: LearningHubDB }

const iso = (at: number) => new Date(at).toISOString()

/** The address a local part names, live or not; null when nothing was ever issued. */
export function addressByLocalPart(
  localPart: string,
  opts: Opts = {},
): CaptureMailAddressRow | null {
  const db = opts.db ?? getDb()
  const row = db
    .select()
    .from(captureMailAddresses)
    .where(eq(captureMailAddresses.localPart, localPart))
    .limit(1)
    .all()
  return row[0] ?? null
}

/** Every address ever issued, newest first, for the settings panel. */
/** One address by its id, for the release path: the owner comes from the address, not the releaser. */
export function addressById(id: string, opts: Opts = {}): CaptureMailAddressRow | null {
  const db = opts.db ?? getDb()
  const row = db
    .select()
    .from(captureMailAddresses)
    .where(eq(captureMailAddresses.id, id))
    .limit(1)
    .all()
  return row[0] ?? null
}

export function addresses(opts: Opts = {}): CaptureMailAddressRow[] {
  const db = opts.db ?? getDb()
  return db.select().from(captureMailAddresses).orderBy(desc(captureMailAddresses.createdAt)).all()
}

/** Store a newly issued address. The id is the caller's, so a test can pass a fixed one. */
export function insertAddress(
  row: {
    id: string
    localPart: string
    label: string
    destinationId: string | null
    tags: string[]
    createdAt: number
    /** The member the address files for; omitted by callers that predate migration 789. */
    ownerId?: string | null
  },
  opts: Opts = {},
): void {
  const db = opts.db ?? getDb()
  db.insert(captureMailAddresses)
    .values({
      ownerId: row.ownerId ?? null,
      id: row.id,
      localPart: row.localPart,
      label: row.label,
      destinationId: row.destinationId,
      tags: row.tags,
      createdAt: iso(row.createdAt),
    })
    .run()
}

/** Turn an address off; mail to it is refused from then on and the refusal names no account. */
export function revokeAddress(id: string, now: number, opts: Opts = {}): boolean {
  const db = opts.db ?? getDb()
  const result = db
    .update(captureMailAddresses)
    .set({ revokedAt: iso(now) })
    .where(and(eq(captureMailAddresses.id, id), isNull(captureMailAddresses.revokedAt)))
    .run()
  return result.changes > 0
}

/** The end of a rotated-away address's grace period. */
export function setExpiry(id: string, expiresAt: number, opts: Opts = {}): void {
  const db = opts.db ?? getDb()
  db.update(captureMailAddresses)
    .set({ expiresAt: iso(expiresAt) })
    .where(eq(captureMailAddresses.id, id))
    .run()
}

/** When the person was last told about held mail on this address; null when never (CAP-21). */
export function lastNotifiedAt(addressId: string, opts: Opts = {}): number | null {
  const db = opts.db ?? getDb()
  const row = db
    .select({ at: captureMailAddresses.lastNotifiedAt })
    .from(captureMailAddresses)
    .where(eq(captureMailAddresses.id, addressId))
    .limit(1)
    .all()
  const at = row[0]?.at
  return at === null || at === undefined ? null : Date.parse(at)
}

/** Record that the person was told about held mail on this address at `at`. */
export function recordNotified(addressId: string, at: number, opts: Opts = {}): void {
  const db = opts.db ?? getDb()
  db.update(captureMailAddresses)
    .set({ lastNotifiedAt: iso(at) })
    .where(eq(captureMailAddresses.id, addressId))
    .run()
}

/** Both sender lists, each as it was stored. */
export function rules(opts: Opts = {}): { allow: string[]; block: string[] } {
  const db = opts.db ?? getDb()
  const rows = db.select().from(captureMailRules).all()
  return {
    allow: rows.filter((row) => row.kind === 'allow').map((row) => row.rule),
    block: rows.filter((row) => row.kind === 'block').map((row) => row.rule),
  }
}

/** Add one sender or domain to a list. Adding the same one twice changes nothing. */
export function addRule(kind: 'allow' | 'block', rule: string, now: number, opts: Opts = {}): void {
  const db = opts.db ?? getDb()
  db.insert(captureMailRules)
    .values({ kind, rule, createdAt: iso(now) })
    .onConflictDoNothing()
    .run()
}

/** Remove one entry from a list, which is what "unblock" does. */
export function removeRule(kind: 'allow' | 'block', rule: string, opts: Opts = {}): boolean {
  const db = opts.db ?? getDb()
  const result = db
    .delete(captureMailRules)
    .where(and(eq(captureMailRules.kind, kind), eq(captureMailRules.rule, rule)))
    .run()
  return result.changes > 0
}

/** Whether this address already took this message id. */
export function seenMessage(addressId: string, messageId: string, opts: Opts = {}): boolean {
  const db = opts.db ?? getDb()
  const row = db
    .select({ messageId: captureMailMessages.messageId })
    .from(captureMailMessages)
    .where(
      and(
        eq(captureMailMessages.addressId, addressId),
        eq(captureMailMessages.messageId, messageId),
      ),
    )
    .limit(1)
    .all()
  return row.length > 0
}

/**
 * The counts the limits need: messages and bytes since local midnight, and this sender's messages
 * in the last hour. Held mail counts too - it was delivered, and counting only captures would let a
 * busy day reset its own limit by holding.
 */
export function usageFor(
  addressId: string,
  sender: string,
  now: number,
  offsetMinutes: number,
  opts: Opts = {},
): MailUsage {
  const db = opts.db ?? getDb()
  // `resetAtLocalMidnight` answers the next reset instant, which is the boundary the person sees;
  // the window this counts is the day that ends there.
  const dayStart = iso(resetAtLocalMidnight(now, offsetMinutes) - 24 * 60 * 60 * 1000)
  const hourAgo = iso(now - 60 * 60 * 1000)
  const today = db
    .select({
      messages: sql<number>`count(*)`,
      bytes: sql<number>`coalesce(sum(${captureMailMessages.byteSize}), 0)`,
    })
    .from(captureMailMessages)
    .where(
      and(
        eq(captureMailMessages.addressId, addressId),
        gte(captureMailMessages.receivedAt, dayStart),
      ),
    )
    .get()
  const hour = db
    .select({ messages: sql<number>`count(*)` })
    .from(captureMailMessages)
    .where(
      and(
        eq(captureMailMessages.addressId, addressId),
        eq(captureMailMessages.sender, sender),
        gte(captureMailMessages.receivedAt, hourAgo),
      ),
    )
    .get()
  return {
    messagesToday: Number(today?.messages ?? 0),
    bytesToday: Number(today?.bytes ?? 0),
    senderMessagesThisHour: Number(hour?.messages ?? 0),
  }
}

/** The distinct senders the receiver has seen, for the item count a domain rule shows. */
export function senders(opts: Opts = {}): string[] {
  const db = opts.db ?? getDb()
  const rows = db
    .selectDistinct({ sender: captureMailMessages.sender })
    .from(captureMailMessages)
    .all()
  return rows.map((row) => row.sender)
}

/**
 * Record what was decided about one delivery. The primary key makes a repeat a no-op rather than a
 * second row, so a retry from the provider cannot double count against the limits.
 */
export function recordMessage(
  row: {
    addressId: string
    messageId: string
    sender: string
    byteSize: number
    receivedAt: number
    outcome: 'captured' | 'held'
    captureId: number | null
  },
  opts: Opts = {},
): void {
  const db = opts.db ?? getDb()
  db.insert(captureMailMessages)
    .values({
      addressId: row.addressId,
      messageId: row.messageId,
      sender: row.sender,
      byteSize: row.byteSize,
      receivedAt: iso(row.receivedAt),
      outcome: row.outcome,
      captureId: row.captureId,
    })
    .onConflictDoNothing()
    .run()
}

/** Hold one message: over a limit, kept whole, and never a capture. */
export function hold(
  row: {
    addressId: string
    messageId: string
    sender: string
    subject: string
    body: string
    byteSize: number
    reason: string
    receivedAt: number
  },
  opts: Opts = {},
): number {
  const db = opts.db ?? getDb()
  const [created] = db
    .insert(captureMailHeld)
    .values({
      addressId: row.addressId,
      messageId: row.messageId,
      sender: row.sender,
      subject: row.subject,
      body: row.body,
      byteSize: row.byteSize,
      reason: row.reason,
      receivedAt: iso(row.receivedAt),
    })
    .returning({ id: captureMailHeld.id })
    .all()
  return created.id
}

/** Held mail that is still waiting: not released, not deleted, oldest first. */
export function heldItems(opts: Opts = {}): CaptureMailHeldRow[] {
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(captureMailHeld)
    .where(and(isNull(captureMailHeld.releasedAt), isNull(captureMailHeld.deletedAt)))
    .orderBy(asc(captureMailHeld.receivedAt))
    .all()
}

/** One held message by id, live or already resolved. */
export function heldItem(id: number, opts: Opts = {}): CaptureMailHeldRow | null {
  const db = opts.db ?? getDb()
  const row = db.select().from(captureMailHeld).where(eq(captureMailHeld.id, id)).limit(1).all()
  return row[0] ?? null
}

/**
 * Mark a held message released, so the panel stops counting it.
 *
 * The row stays as the audit record - which message, why it was held, when it was released - and the
 * message itself lives in the capture the release made, so the body and subject are cleared here the
 * way a delete clears them (#7958). Nothing draws a released row's text: `heldItems` filters resolved
 * rows out, and the only reader of a resolved row is the release and delete action itself, which
 * reads it before it acts. A second press answers from `captureIdForMessage`.
 */
export function markHeldReleased(id: number, now: number, opts: Opts = {}): boolean {
  const db = opts.db ?? getDb()
  const result = db
    .update(captureMailHeld)
    .set({ releasedAt: iso(now), body: '', subject: '' })
    .where(and(eq(captureMailHeld.id, id), isNull(captureMailHeld.releasedAt)))
    .run()
  return result.changes > 0
}

/** The capture a released message became, or null when the release never recorded one. */
export function captureIdForMessage(
  addressId: string,
  messageId: string,
  opts: Opts = {},
): number | null {
  const db = opts.db ?? getDb()
  const rows = db
    .select({ captureId: captureMailMessages.captureId })
    .from(captureMailMessages)
    .where(
      and(
        eq(captureMailMessages.addressId, addressId),
        eq(captureMailMessages.messageId, messageId),
      ),
    )
    .limit(1)
    .all()
  return rows[0]?.captureId ?? null
}

/**
 * Name the capture a held message became, on the row the receiver already wrote.
 *
 * `recordMessage` is insert-or-nothing, and the receiver writes its `held` row when it holds the
 * message, so the release's `captured` row loses the primary key and its capture id is dropped. This
 * is the write that puts the id on the row that exists. Idempotent: it sets the same two values a
 * second time and matches no row when the message was never recorded.
 */
export function setMessageCaptureId(
  addressId: string,
  messageId: string,
  captureId: number,
  opts: Opts = {},
): void {
  const db = opts.db ?? getDb()
  db.update(captureMailMessages)
    .set({ captureId, outcome: 'captured' })
    .where(
      and(
        eq(captureMailMessages.addressId, addressId),
        eq(captureMailMessages.messageId, messageId),
      ),
    )
    .run()
}

/** Mark a held message deleted, which drops its body and subject from the list. */
export function markHeldDeleted(id: number, now: number, opts: Opts = {}): boolean {
  const db = opts.db ?? getDb()
  const result = db
    .update(captureMailHeld)
    .set({ deletedAt: iso(now), body: '', subject: '' })
    .where(and(eq(captureMailHeld.id, id), isNull(captureMailHeld.deletedAt)))
    .run()
  return result.changes > 0
}

/** Record one refusal, as a kind and a time and nothing else. */
export function recordEvent(
  kind: 'blocked-sender' | 'unauthorized' | 'burst' | 'policy-violated',
  at: number,
  opts: Opts = {},
): void {
  const db = opts.db ?? getDb()
  db.insert(captureMailEvents)
    .values({ kind, at: iso(at) })
    .run()
}

/** The refusals since a time, which is the input the repeated abuse report counts. */
export function eventsSince(
  since: number,
  opts: Opts = {},
): { at: number; kind: 'blocked-sender' | 'unauthorized' | 'burst' | 'policy-violated' }[] {
  const db = opts.db ?? getDb()
  const rows = db
    .select()
    .from(captureMailEvents)
    .where(gte(captureMailEvents.at, iso(since)))
    .orderBy(desc(captureMailEvents.at))
    .all()
  return rows.map((row) => ({ at: Date.parse(row.at), kind: row.kind }))
}

/** The name of a deck, or null when no deck has that id (a destination that no longer exists). */
export function deckName(id: string, opts: Opts = {}): string | null {
  const numeric = Number(id)
  if (!Number.isInteger(numeric)) return null
  const db = opts.db ?? getDb()
  const row = db
    .select({ name: decks.name })
    .from(decks)
    .where(eq(decks.id, numeric))
    .limit(1)
    .all()
  return row[0]?.name ?? null
}

/** Every deck id as the destination picker spells it, for validating an alias destination. */
export function deckIds(opts: Opts = {}): string[] {
  const db = opts.db ?? getDb()
  return db
    .select({ id: decks.id })
    .from(decks)
    .all()
    .map((row) => String(row.id))
}

/**
 * Files a capture under a path (the capture's own `folder`, the one filing field a quick capture
 * carries). Only a capture that is still unfiled is touched, so a retry never moves it again.
 */
export function fileCaptureUnder(captureId: number, folder: string, opts: Opts = {}): boolean {
  const db = opts.db ?? getDb()
  const result = db
    .update(quickCaptures)
    .set({ folder })
    .where(and(eq(quickCaptures.id, captureId), isNull(quickCaptures.folder)))
    .run()
  return result.changes > 0
}
