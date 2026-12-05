/**
 * Study buddies storage (spec SOC-1001 to 1004). Rules come from `@learning-hub/core/buddies`;
 * this file stores rows and applies them. A buddy view carries only the four allow-listed
 * figures, and ending a pairing cuts the view at once. No card text is stored here.
 */
import { and, eq, or } from 'drizzle-orm'
import {
  accept,
  checkDeletable,
  end,
  invite,
  replyToCheck,
  sendPeerCheck,
  DEFAULT_SHARE,
  type BuddyShareSettings,
  type Pairing,
  type PeerCheck,
} from '@learning-hub/core/buddies'
import { filterContentSafety } from '@learning-hub/core/online'
import { getDb, type LearningHubDB } from '../client'
import { buddyPairings, buddyPeerChecks, buddyShare } from '../schema'
import type { BuddyPairingRow, BuddyPeerCheckRow } from '../schema'

const toPairing = (r: BuddyPairingRow): Pairing => ({
  id: r.id,
  courseId: r.courseId,
  inviter: r.inviter,
  invitee: r.invitee,
  state: r.state,
  lastActiveAt: r.lastActiveAt,
  endedBy: r.endedBy,
})

const toCheck = (r: BuddyPeerCheckRow): PeerCheck => ({
  id: r.id,
  pairingId: r.pairingId,
  text: r.body,
  createdAt: r.createdAt,
  verdict: r.verdict ?? null,
  comment: r.comment ?? null,
  closedAt: r.closedAt ?? null,
})

function all(db: LearningHubDB): Pairing[] {
  return db.select().from(buddyPairings).all().map(toPairing)
}

export function inviteBuddy(
  input: { id: string; courseId: string; inviter: string; invitee: string; now: number },
  database?: LearningHubDB,
) {
  const db = database ?? getDb()
  const res = invite(all(db), input)
  if (!res.ok) return res
  const p = res.pairing
  db.insert(buddyPairings)
    .values({
      id: p.id,
      courseId: p.courseId,
      inviter: p.inviter,
      invitee: p.invitee,
      state: 'invited',
      lastActiveAt: p.lastActiveAt,
      createdAt: input.now,
    })
    .run()
  return res
}

export function acceptBuddy(id: string, by: string, now: number, database?: LearningHubDB) {
  const db = database ?? getDb()
  const res = accept(all(db), id, by, now)
  if (!res.ok) return res
  db.update(buddyPairings)
    .set({ state: 'active', lastActiveAt: now })
    .where(eq(buddyPairings.id, id))
    .run()
  return res
}

/** Ends the pairing for both. The other side is told it ended, never why. */
export function endBuddy(id: string, by: string, database?: LearningHubDB): boolean {
  const db = database ?? getDb()
  const row = db.select().from(buddyPairings).where(eq(buddyPairings.id, id)).get()
  if (!row) return false
  const next = end(toPairing(row), by)
  if (next.state !== 'ended' || row.state === 'ended') return false
  db.update(buddyPairings)
    .set({ state: 'ended', endedBy: by })
    .where(eq(buddyPairings.id, id))
    .run()
  return true
}

export function listBuddyPairings(alias: string, database?: LearningHubDB) {
  const db = database ?? getDb()
  return db
    .select()
    .from(buddyPairings)
    .where(
      and(
        or(eq(buddyPairings.inviter, alias), eq(buddyPairings.invitee, alias)),
        or(eq(buddyPairings.state, 'invited'), eq(buddyPairings.state, 'active')),
      ),
    )
    .all()
    .map((r) => ({
      id: r.id,
      courseId: r.courseId,
      state: r.state,
      // A buddy is named by alias only, and a pending invite from someone else is marked incoming.
      buddy: r.inviter === alias ? r.invitee : r.inviter,
      incoming: r.state === 'invited' && r.invitee === alias,
      lastActiveAt: r.lastActiveAt,
    }))
}

export function getShareSettings(
  pairingId: string,
  alias: string,
  database?: LearningHubDB,
): BuddyShareSettings {
  const db = database ?? getDb()
  const r = db
    .select()
    .from(buddyShare)
    .where(and(eq(buddyShare.pairingId, pairingId), eq(buddyShare.alias, alias)))
    .get()
  return r
    ? {
        courseName: r.courseName,
        daysStudiedThisWeek: r.daysStudied,
        itemsDoneThisWeek: r.itemsDone,
        streak: r.streak,
      }
    : { ...DEFAULT_SHARE }
}

export function setShareSettings(
  pairingId: string,
  alias: string,
  s: BuddyShareSettings,
  database?: LearningHubDB,
): boolean {
  const db = database ?? getDb()
  const p = db.select().from(buddyPairings).where(eq(buddyPairings.id, pairingId)).get()
  if (!p || (p.inviter !== alias && p.invitee !== alias)) return false
  const values = {
    pairingId,
    alias,
    courseName: s.courseName,
    daysStudied: s.daysStudiedThisWeek,
    itemsDone: s.itemsDoneThisWeek,
    streak: s.streak,
  }
  db.insert(buddyShare)
    .values(values)
    .onConflictDoUpdate({ target: [buddyShare.pairingId, buddyShare.alias], set: values })
    .run()
  return true
}

export function sendBuddyCheck(
  input: { id: string; pairingId: string; sender: string; text: string; now: number },
  database?: LearningHubDB,
) {
  const db = database ?? getDb()
  const p = db.select().from(buddyPairings).where(eq(buddyPairings.id, input.pairingId)).get()
  if (!p || (p.inviter !== input.sender && p.invitee !== input.sender)) {
    return { ok: false as const, error: { code: 'not_active' as const } }
  }
  const existing = db
    .select()
    .from(buddyPeerChecks)
    .where(eq(buddyPeerChecks.pairingId, input.pairingId))
    .all()
    .map(toCheck)
  const res = sendPeerCheck(
    toPairing(p),
    existing,
    { id: input.id, text: input.text },
    filterContentSafety,
    input.now,
  )
  if (!res.ok) return res
  db.insert(buddyPeerChecks)
    .values({
      id: input.id,
      pairingId: input.pairingId,
      sender: input.sender,
      body: input.text,
      createdAt: input.now,
    })
    .run()
  return res
}

/** Only the buddy, not the sender, answers a check. */
export function replyBuddyCheck(
  input: { id: string; by: string; verdict: string; comment: string; now: number },
  database?: LearningHubDB,
) {
  const db = database ?? getDb()
  const row = db.select().from(buddyPeerChecks).where(eq(buddyPeerChecks.id, input.id)).get()
  if (!row || row.sender === input.by) return { ok: false as const, error: 'not_found' as const }
  const p = db.select().from(buddyPairings).where(eq(buddyPairings.id, row.pairingId)).get()
  if (!p || p.state !== 'active' || (p.inviter !== input.by && p.invitee !== input.by)) {
    return { ok: false as const, error: 'not_found' as const }
  }
  const res = replyToCheck(toCheck(row), input, input.now)
  if (!res.ok) return res
  db.update(buddyPeerChecks)
    .set({ verdict: res.check.verdict, comment: res.check.comment, closedAt: input.now })
    .where(eq(buddyPeerChecks.id, input.id))
    .run()
  return res
}

/** The check list a person sees: their own sent and received checks, newest first. */
export function listBuddyChecks(pairingId: string, alias: string, database?: LearningHubDB) {
  const db = database ?? getDb()
  const p = db.select().from(buddyPairings).where(eq(buddyPairings.id, pairingId)).get()
  if (!p || (p.inviter !== alias && p.invitee !== alias)) return null
  return db
    .select()
    .from(buddyPeerChecks)
    .where(eq(buddyPeerChecks.pairingId, pairingId))
    .all()
    .sort((a, b) => b.createdAt - a.createdAt)
    .map((r) => ({
      id: r.id,
      mine: r.sender === alias,
      text: r.body,
      verdict: r.verdict ?? null,
      comment: r.comment ?? null,
      closedAt: r.closedAt ?? null,
      createdAt: r.createdAt,
    }))
}

/** Deletes closed checks 30 days after they closed. */
export function purgeBuddyChecks(now: number, database?: LearningHubDB): number {
  const db = database ?? getDb()
  const rows = db.select().from(buddyPeerChecks).all()
  let n = 0
  for (const r of rows) {
    if (checkDeletable(toCheck(r), now)) {
      db.delete(buddyPeerChecks).where(eq(buddyPeerChecks.id, r.id)).run()
      n++
    }
  }
  return n
}
