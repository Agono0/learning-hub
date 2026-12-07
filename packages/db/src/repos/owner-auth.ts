/**
 * Owner identity, pairing and verified sessions (lane L5). The rules live in
 * `@learning-hub/core/auth`; this file reads and writes the rows and wires the lookup the
 * resolver needs.
 *
 * Issuing a pairing is a LOCAL act (the CLI or the native set-up step), never an HTTP route.
 * Redeeming one needs the secret, creates the owner and the first session in one transaction, and
 * is refused for good once an owner exists. Nothing here assigns an existing actor id to anyone:
 * adoption only happens when the issuer named the id.
 */
import { randomUUID } from 'node:crypto'
import { and, eq, gt, isNull, or } from 'drizzle-orm'
import { pageWorkspaceRoleFor, pageWorkspaceSeats } from './page-workspace-members'
import {
  CAP_ALL,
  SESSION_ABSOLUTE_DAYS,
  decidePairing,
  generateSessionToken,
  hashSessionToken,
  newPairing,
  ownerActorFor,
  type AuthSession,
  type PairingOwnerChoice,
  type PairingRecord,
  type PairingRefusal,
  type PrincipalLookup,
  type SessionKind,
} from '@learning-hub/core/auth/index'
import { resolveRoleCapabilities } from '@learning-hub/core/workspace/capabilities'
import { getDb, type LearningHubDB } from '../client'
import { loadMemberCapabilities } from './workspace-audit-trail'
import { withTransaction } from '../transaction'
import {
  apiKeys,
  ownerIdentity,
  ownerPairingFailures,
  ownerPairings,
  pageWorkspaces,
  userSessions,
  workspaceMembers,
  workspaces,
} from '../schema'
import { authenticateKey } from './api-keys'

type Opts = { db?: LearningHubDB; now?: number }
const DAY_MS = 86_400_000

/**
 * The calendar day in UTC, `YYYY-MM-DD`. One definition, imported by every door that has to agree
 * about what "today" is - a second copy is how two doors come to disagree about the same member on
 * the same day.
 */
export function todayUtc(now: Date | string = new Date()): string {
  return new Date(now).toISOString().slice(0, 10)
}

export function getOwnerActorId(opts: Opts = {}): string | null {
  const db = opts.db ?? getDb()
  return db.select().from(ownerIdentity).get()?.actorId ?? null
}

/** Make a pairing. Returns the secret once; only its hash is stored. */
export function issuePairing(
  input: { owner: PairingOwnerChoice; issuedVia: PairingRecord['issuedVia'] },
  opts: Opts = {},
): { secret: string; id: string; expiresAt: string } {
  const db = opts.db ?? getDb()
  if (getOwnerActorId({ db })) throw new Error('an owner is already paired on this install')
  const nowMs = opts.now ?? Date.now()
  const { secret, record } = newPairing({
    id: randomUUID(),
    nowMs,
    owner: input.owner,
    issuedVia: input.issuedVia,
  })
  db.insert(ownerPairings)
    .values({
      id: record.id,
      codeHash: record.codeHash,
      createdAt: record.createdAt,
      expiresAt: record.expiresAt,
      consumedAt: null,
      ownerMode: record.owner.mode,
      adoptActorId: record.owner.mode === 'adopt' ? record.owner.actorId : null,
      issuedVia: record.issuedVia,
    })
    .run()
  return { secret, id: record.id, expiresAt: record.expiresAt }
}

/**
 * Pair one more browser or device for the SAME owner. Needs an owner to exist; the caller proves
 * it is the owner first (an authenticated session route, or the local CLI with DB access). Same
 * 256-bit hashed one-time secret and TTL as the first pairing. It can only ever open a session
 * for the existing owner actor: redeeming it never creates or changes an owner.
 */
export function issueDevicePairing(
  input: { issuedVia: PairingRecord['issuedVia'] },
  opts: Opts = {},
): { secret: string; id: string; expiresAt: string } {
  const db = opts.db ?? getDb()
  const owner = getOwnerActorId({ db })
  if (!owner) throw new Error('pair an owner first')
  const nowMs = opts.now ?? Date.now()
  const { secret, record } = newPairing({
    id: randomUUID(),
    nowMs,
    owner: { mode: 'adopt', actorId: owner },
    issuedVia: input.issuedVia,
  })
  db.insert(ownerPairings)
    .values({
      id: record.id,
      codeHash: record.codeHash,
      createdAt: record.createdAt,
      expiresAt: record.expiresAt,
      consumedAt: null,
      ownerMode: 'device',
      adoptActorId: owner,
      issuedVia: record.issuedVia,
    })
    .run()
  return { secret, id: record.id, expiresAt: record.expiresAt }
}

function toRecord(r: typeof ownerPairings.$inferSelect): PairingRecord {
  return {
    id: r.id,
    codeHash: r.codeHash,
    createdAt: r.createdAt,
    expiresAt: r.expiresAt,
    consumedAt: r.consumedAt,
    owner:
      (r.ownerMode === 'adopt' || r.ownerMode === 'device') && r.adoptActorId
        ? { mode: 'adopt', actorId: r.adoptActorId }
        : { mode: 'fresh' },
    issuedVia: r.issuedVia,
  }
}

export type RedeemResult =
  | { ok: true; actorId: string; sessionId: string; token: string; expiresAt: string }
  | { ok: false; refusal: PairingRefusal; retryAfterSeconds?: number }

/**
 * Present a pairing secret. On success creates the owner and the first session atomically; the
 * pairing is consumed in the same transaction, so two racing redemptions make exactly one owner
 * (the unique `singleton` index is the backstop). Every refusal except `owner_exists`/`locked`
 * is logged for the global lockout.
 */
export function redeemPairing(
  input: { secret: string; kind: SessionKind; deviceLabel: string; region?: string | null },
  opts: Opts = {},
): RedeemResult {
  const db = opts.db ?? getDb()
  const nowMs = opts.now ?? Date.now()
  return withTransaction((tx) => {
    const t = tx as unknown as LearningHubDB
    const failures = t
      .select()
      .from(ownerPairingFailures)
      .where(gt(ownerPairingFailures.at, nowMs - 2 * 60 * 60_000))
      .all()
      .map((f) => f.at)
    const candidates = t
      .select()
      .from(ownerPairings)
      .where(isNull(ownerPairings.consumedAt))
      .all()
      .map(toRecord)
    // A used secret must answer `used`, so consumed rows are part of the candidate set too.
    const consumed = t
      .select()
      .from(ownerPairings)
      .all()
      .filter((r) => r.consumedAt !== null)
      .map(toRecord)
    const ownerRow = t.select().from(ownerIdentity).get()
    if (ownerRow) {
      // An owner exists: only a device pairing for that same owner can open a session.
      const deviceRows = t
        .select()
        .from(ownerPairings)
        .all()
        .filter((r) => r.ownerMode === 'device' && r.adoptActorId === ownerRow.actorId)
        .map(toRecord)
      const dd = decidePairing({
        presented: input.secret,
        candidates: deviceRows,
        failureTimesMs: failures,
        ownerExists: false,
        nowMs,
      })
      if (!dd.ok) {
        if (dd.refusal !== 'locked') t.insert(ownerPairingFailures).values({ at: nowMs }).run()
        return {
          ok: false,
          refusal: dd.refusal === 'locked' ? 'locked' : 'owner_exists',
          retryAfterSeconds: dd.retryAfterSeconds,
        }
      }
      t.update(ownerPairings)
        .set({ consumedAt: new Date(nowMs).toISOString() })
        .where(and(eq(ownerPairings.id, dd.record.id), isNull(ownerPairings.consumedAt)))
        .run()
      const ds = createVerifiedSession(
        {
          actorId: ownerRow.actorId,
          kind: input.kind,
          deviceLabel: input.deviceLabel,
          region: input.region,
        },
        { db: t, now: nowMs },
      )
      return { ok: true, actorId: ownerRow.actorId, ...ds }
    }
    const decision = decidePairing({
      presented: input.secret,
      candidates: [...candidates, ...consumed],
      failureTimesMs: failures,
      ownerExists: t.select().from(ownerIdentity).get() !== undefined,
      nowMs,
    })
    if (!decision.ok) {
      if (decision.refusal !== 'owner_exists' && decision.refusal !== 'locked') {
        t.insert(ownerPairingFailures).values({ at: nowMs }).run()
      }
      return { ok: false, refusal: decision.refusal, retryAfterSeconds: decision.retryAfterSeconds }
    }
    const nowIso = new Date(nowMs).toISOString()
    const actorId = ownerActorFor(decision.record)
    t.update(ownerPairings)
      .set({ consumedAt: nowIso })
      .where(and(eq(ownerPairings.id, decision.record.id), isNull(ownerPairings.consumedAt)))
      .run()
    t.insert(ownerIdentity)
      .values({
        id: randomUUID(),
        singleton: 1,
        actorId,
        ownerMode: decision.record.owner.mode,
        pairingId: decision.record.id,
        createdAt: nowIso,
      })
      .run()
    const session = createVerifiedSession(
      { actorId, kind: input.kind, deviceLabel: input.deviceLabel, region: input.region },
      { db: t, now: nowMs },
    )
    return { ok: true, actorId, ...session }
  }, db)
}

/** A session the client can present: returns the token once, stores only its hash. */
export function createVerifiedSession(
  input: {
    actorId: string
    kind: SessionKind
    deviceLabel: string
    region?: string | null
    workspaceId?: string | null
    persistent?: boolean
  },
  opts: Opts = {},
): { sessionId: string; token: string; expiresAt: string } {
  const db = opts.db ?? getDb()
  const nowMs = opts.now ?? Date.now()
  const nowIso = new Date(nowMs).toISOString()
  const token = generateSessionToken()
  const id = randomUUID()
  const expiresAt = new Date(nowMs + SESSION_ABSOLUTE_DAYS * DAY_MS).toISOString()
  db.insert(userSessions)
    .values({
      id,
      actorId: input.actorId,
      kind: input.kind,
      deviceLabel: input.deviceLabel.trim().slice(0, 120) || input.kind,
      region: input.region ?? null,
      workspaceId: input.workspaceId ?? null,
      createdAt: nowIso,
      lastSeenAt: nowIso,
      absoluteExpiresAt: expiresAt,
      persistent: input.persistent ?? false,
      tokenHash: hashSessionToken(token),
    })
    .run()
  return { sessionId: id, token, expiresAt }
}

/** The lookup the core resolver needs, over a real database. */
export function principalLookup(opts: Opts = {}): PrincipalLookup {
  const db = opts.db ?? getDb()
  return {
    sessionByTokenHash(tokenHash) {
      const row = db.select().from(userSessions).where(eq(userSessions.tokenHash, tokenHash)).get()
      return row ? (row as unknown as AuthSession) : null
    },
    touchSession(id, nowIso) {
      db.update(userSessions)
        .set({ lastSeenAt: nowIso })
        .where(and(eq(userSessions.id, id), isNull(userSessions.revokedAt)))
        .run()
    },
    authenticateKey(presented, route, nowMs) {
      const owner = getOwnerActorId({ db })
      const res = authenticateKey(
        presented,
        {
          route,
          now: nowMs,
          principalActive: (ws, pid) => principalActive(db, ws, pid, owner, true),
        },
        db,
      )
      if (!res.ok) return { ok: false, reason: res.refusal }
      const row = db.select().from(apiKeys).where(eq(apiKeys.id, res.key.id)).get()
      return {
        ok: true,
        actorId: row?.principalId ?? '',
        workspaceId: res.key.workspaceId,
        scopes: res.key.scopes,
        keyId: res.key.id,
      }
    },
    ownerActorId: () => getOwnerActorId({ db }),
    actorOwnsOrBelongs(actorId, workspaceId) {
      return principalActive(db, workspaceId, actorId, getOwnerActorId({ db }), true)
    },
    /**
     * The seat's capabilities: what the person who minted a key may do here.
     *
     * The owner's seat is `*`. A member's is their role's set, resolved in the one place that
     * handles a built-in name and a custom role id the same way (`loadMemberCapabilities`, ADX-002);
     * the seat test is the same one `principalActive` applies, so an end date that has arrived
     * ends the seat here too. A page workspace keeps its people in `page_workspace_members`, and
     * its role is a built-in role name, so the same resolver answers it. No seat, no capabilities.
     */
    seatCapabilities(actorId, workspaceId) {
      const owner = getOwnerActorId({ db })
      if (owner !== null && actorId === owner) return [CAP_ALL]
      if (workspaceId === null || actorId === '') return []
      const member = db
        .select({ id: workspaceMembers.id })
        .from(workspaceMembers)
        .where(
          and(
            eq(workspaceMembers.workspaceId, workspaceId),
            or(eq(workspaceMembers.actorId, actorId), eq(workspaceMembers.id, actorId)),
            eq(workspaceMembers.state, 'active'),
            isNull(workspaceMembers.removedAt),
            or(isNull(workspaceMembers.endsAt), gt(workspaceMembers.endsAt, todayUtc())),
          ),
        )
        .get()
      if (member) return loadMemberCapabilities(workspaceId, member.id, { db }).capabilities
      const pageRole = pageWorkspaceRoleFor({ workspaceId, principalId: actorId }, { db })
      return pageRole === null ? [] : resolveRoleCapabilities({ baseRole: pageRole })
    },
  }
}

/**
 * The owner always has a seat in a live workspace; anyone else needs an active member row in it.
 * A deleted tenant workspace seats nobody. `held-for-support` and `read-only-deleting` still
 * seat, on purpose: they are states of a workspace that is not deleted.
 *
 * `allowPage` is true for session lookups and for the key path. A page workspace is a different
 * table, its people live in `page_workspace_members` rather than `workspace_members`, and a key
 * pinned to a page workspace authenticates against those seats; the key's scopes still bound what
 * it may do there (PRM-004: `page:read` and `page:write` are sold, recorded and mapped). The key
 * path passed false until 2026-12-04, so every key pinned to a page workspace answered 401
 * `key_refused` and those two scopes could not be used by any key at all.
 */
function principalActive(
  db: LearningHubDB,
  workspaceId: string | null,
  principalId: string,
  owner: string | null,
  allowPage = false,
): boolean {
  if (principalId === '') return false
  if (workspaceId === null) return owner !== null && principalId === owner
  const live = db
    .select({ id: workspaces.id })
    .from(workspaces)
    .where(and(eq(workspaces.id, workspaceId), isNull(workspaces.deletedAt)))
    .get()
  if (owner !== null && principalId === owner) {
    if (live !== undefined) return true
    if (!allowPage) return false
    const page = db.select().from(pageWorkspaces).where(eq(pageWorkspaces.id, workspaceId)).get()
    return page !== undefined && page.deletedAt === null
  }
  if (live === undefined) {
    // A page workspace has no `workspace_members` rows; its people are in
    // `page_workspace_members`, which a session or a scoped key authenticates against (PRM-004).
    if (!allowPage) return false
    return pageWorkspaceSeats({ workspaceId, principalId }, { db })
  }
  // A member row is assumed by its `actorId` (migration 431); the row id still counts for the
  // callers that hold the member id, such as a key pinned to a member. `actor_id` is not unique
  // and a removed-then-reinvited member has two rows, so the live-row test is in the query: a
  // dead row must not shadow a live one.
  const m = db
    .select({ id: workspaceMembers.id })
    .from(workspaceMembers)
    .where(
      and(
        eq(workspaceMembers.workspaceId, workspaceId),
        or(eq(workspaceMembers.actorId, principalId), eq(workspaceMembers.id, principalId)),
        eq(workspaceMembers.state, 'active'),
        isNull(workspaceMembers.removedAt),
        // MXP-001: an end date that has arrived ends the seat, and it does so here, at the gate,
        // rather than depending on a sweep having run. The column is a calendar day, so the
        // comparison is a day comparison: a member is seated while their end date is still ahead.
        or(isNull(workspaceMembers.endsAt), gt(workspaceMembers.endsAt, todayUtc())),
      ),
    )
    .get()
  return m !== undefined
}

/** Tables whose rows mean "this install already holds the person's own data". */
const CONTENT_TABLES = ['cards', 'decks', 'tasks', 'goals', 'journal_entries', 'page_workspaces']

/**
 * True when the database already holds content that was filed before sign-in existed. Used only
 * to word the first-run screen ("keep my existing data"); it never decides anything by itself and
 * never assigns an actor. Tables that do not exist are skipped.
 */
export function hasExistingData(opts: { db?: LearningHubDB } = {}): boolean {
  const raw = (opts.db ?? getDb()).$client
  for (const table of CONTENT_TABLES) {
    try {
      if (raw.prepare(`SELECT 1 FROM "${table}" LIMIT 1`).get()) return true
    } catch {
      // The table is not part of this schema version.
    }
  }
  return false
}

/** The actor id the app filed every row under before sign-in existed. */
export const PRE_AUTH_ACTOR_ID = 'local'
