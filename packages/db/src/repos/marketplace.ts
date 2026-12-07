/**
 * Design marketplace repository (lane L11b, spec 07 MKT-300 to MKT-303).
 *
 * The catalog is real local data: the built-in palettes (code) plus the listings
 * the learner published or imported as a listing pack. Installing copies a
 * listing's document into `designs` through the same validator the editor uses,
 * records its origin and version, and never activates silently (MKT-302 rule 2).
 * Updates snapshot the installed copy first (three versions kept) and either
 * apply cleanly or leave the installed copy untouched.
 */
import { and, asc, desc, eq, isNull } from 'drizzle-orm'
import {
  buildListing,
  builtinListings,
  docFingerprint,
  nextCopyId,
  trimHistory,
  type InstallRecord,
  type Listing,
} from '@learning-hub/core/marketplace'
import { isBuiltinDesignId, type DesignSystem } from '@learning-hub/core/design-systems'
import type { QuotaState } from '@learning-hub/core/online/quota'
import { getDb, type LearningHubDB } from '../client'
import { designVersions, marketplaceInstalls, marketplaceListings } from '../schema'
import { withTransaction, type Transaction } from '../transaction'
import {
  DesignConflictError,
  coerceDocument,
  createDesign,
  designIds,
  getDesign,
  setActiveDesign,
  updateDesign,
  archiveDesign,
} from './designs'

type Db = LearningHubDB | Transaction

/** Publishing or activating a design whose required contrast pairs fail (MKT-301 rule 3). */
export class MarketplaceGateError extends Error {
  readonly failing: string[]
  constructor(message: string, failing: string[]) {
    super(message)
    this.name = 'MarketplaceGateError'
    this.failing = failing
  }
}

/** Unknown listing, the action does not apply to its state, or the caller may not do it. */
export class MarketplaceStateError extends Error {
  readonly status: 400 | 403 | 404 | 409
  constructor(message: string, status: 400 | 403 | 404 | 409 = 409) {
    super(message)
    this.name = 'MarketplaceStateError'
    this.status = status
  }
}

function run<T>(db: Db, cb: (tx: Transaction) => T): T {
  // A transaction handle nests as a savepoint; the root handle opens a real transaction.
  return withTransaction((tx) => cb(tx) as never, db as LearningHubDB) as T
}

function installCounts(db: Db): Map<string, number> {
  const rows = db.select().from(marketplaceInstalls).all()
  return new Map(rows.map((r) => [r.listingId, r.installs]))
}

function toListing(
  row: typeof marketplaceListings.$inferSelect,
  counts: Map<string, number>,
): Listing {
  const doc = coerceDocument(row.doc)
  return {
    ...buildListing({
      doc,
      version: row.version,
      major: row.major ?? 1,
      source: row.source,
      now: row.updatedAt,
      publishedAt: row.publishedAt,
      installCount: counts.get(row.listingId) ?? 0,
    }),
  }
}

/** Every listing a learner can browse: built-ins first in code order, then published ones. */
export function listCatalog(db: Db = getDb()): Listing[] {
  const counts = installCounts(db)
  const builtins = builtinListings().map((l) => ({ ...l, installCount: counts.get(l.id) ?? 0 }))
  const rows = db
    .select()
    .from(marketplaceListings)
    .where(isNull(marketplaceListings.withdrawnAt))
    .orderBy(desc(marketplaceListings.updatedAt))
    .all()
  const own: Listing[] = []
  for (const row of rows) {
    try {
      own.push(toListing(row, counts))
    } catch {
      // A row that no longer validates (newer client wrote it) is skipped, not fatal to the catalog.
    }
  }
  return [...builtins, ...own]
}

/** One listing, including a withdrawn one (a saved link shows a notice, not a 404: MKT-301 rule 6). */
export function getListing(
  listingId: string,
  db: Db = getDb(),
): { listing: Listing; withdrawn: boolean } | null {
  const id = listingId.trim()
  const counts = installCounts(db)
  const builtin = builtinListings().find((l) => l.id === id)
  if (builtin)
    return { listing: { ...builtin, installCount: counts.get(id) ?? 0 }, withdrawn: false }
  const row = db
    .select()
    .from(marketplaceListings)
    .where(eq(marketplaceListings.listingId, id))
    .get()
  if (!row) return null
  return { listing: toListing(row, counts), withdrawn: row.withdrawnAt !== null }
}

function gate(doc: DesignSystem): void {
  const probe = buildListing({ doc, version: 1, source: 'own', now: new Date().toISOString() })
  if (!probe.passesAA) {
    throw new MarketplaceGateError(
      'This design fails required contrast pairs and cannot be published.',
      probe.failingPairs,
    )
  }
}

/**
 * Publish one of the learner's designs, or an imported listing pack document, to the local catalog. The
 * version rises by one only when the content changed, so re-publishing is harmless.
 */
export const LISTING_MAJOR_MIN = 1
export const LISTING_MAJOR_MAX = 999

/**
 * The publisher's major, checked (MKT-903 rule 3). It is a whole number from 1 to 999; anything else
 * is a mistake in the caller and throws here rather than reaching a row where the queue would read it.
 */
function checkedMajor(major: number | undefined): number {
  if (major === undefined) return 1
  if (!Number.isInteger(major) || major < LISTING_MAJOR_MIN || major > LISTING_MAJOR_MAX) {
    throw new MarketplaceStateError(
      `A listing major is a whole number from ${LISTING_MAJOR_MIN} to ${LISTING_MAJOR_MAX}.`,
      400,
    )
  }
  return major
}

export function publishListing(
  input: {
    doc: unknown
    source?: 'own' | 'imported'
    version?: number
    major?: number
    /** The workspace publishing this listing: the only one that may unpublish it (#5751). */
    ownerWorkspaceId?: string | null
  },
  db: Db = getDb(),
): { listing: Listing; created: boolean; versionBumped: boolean } {
  const doc = coerceDocument(input.doc)
  const major = checkedMajor(input.major)
  if (isBuiltinDesignId(doc.id)) {
    throw new DesignConflictError(`"${doc.id}" is a built-in design and is always in the catalog.`)
  }
  gate(doc)
  const source = input.source ?? 'own'
  return run(db, (tx) => {
    const now = new Date().toISOString()
    const existing = tx
      .select()
      .from(marketplaceListings)
      .where(eq(marketplaceListings.listingId, doc.id))
      .get()
    const payload = doc as unknown as Record<string, unknown>
    if (!existing) {
      tx.insert(marketplaceListings)
        .values({
          listingId: doc.id,
          version: Math.max(1, input.version ?? 1),
          major,
          source,
          ownerWorkspaceId: input.ownerWorkspaceId ?? null,
          doc: payload,
          publishedAt: now,
          updatedAt: now,
        })
        .run()
      return { listing: getListing(doc.id, tx)!.listing, created: true, versionBumped: false }
    }
    if (existing.source !== source) {
      throw new MarketplaceStateError(
        `A listing with id "${doc.id}" already exists from another source.`,
      )
    }
    const before = coerceDocument(existing.doc)
    /** A publish that says nothing about the major keeps the one already on the row. */
    const nextMajor = input.major === undefined ? existing.major : major
    const changed = docFingerprint(before) !== docFingerprint(doc)
    const version = changed ? Math.max(existing.version + 1, input.version ?? 0) : existing.version
    tx.update(marketplaceListings)
      .set({
        version,
        major: nextMajor,
        doc: payload,
        updatedAt: changed ? now : existing.updatedAt,
        withdrawnAt: null,
      })
      .where(eq(marketplaceListings.id, existing.id))
      .run()
    return { listing: getListing(doc.id, tx)!.listing, created: false, versionBumped: changed }
  })
}

/** Take the learner's own listing out of the catalog. Installs of it keep working. */
/**
 * Who is asking to withdraw a listing (#5751). `workspaceId` is the caller's workspace, or null for
 * a caller that has none. `isInstallOwner` is the one caller allowed to withdraw a row that records
 * no publisher: rows written before the column existed cannot say whose they are, and refusing them
 * outright would strand every listing already in a catalog.
 */
export interface WithdrawScope {
  workspaceId: string | null
  isInstallOwner?: boolean
}

export function withdrawListing(
  listingId: string,
  scope: WithdrawScope,
  db: Db = getDb(),
): boolean {
  const row = db
    .select()
    .from(marketplaceListings)
    .where(eq(marketplaceListings.listingId, listingId.trim()))
    .get()
  if (!row) throw new MarketplaceStateError('No such listing.', 404)
  if (row.source !== 'own')
    throw new MarketplaceStateError('Only your own listings can be unpublished.')
  // The row's publisher, not the row's kind, decides who may unpublish it. `source: 'own'` is true
  // of every listing this install published, including other workspaces' ones.
  const mayWithdraw =
    row.ownerWorkspaceId === null
      ? scope.isInstallOwner === true
      : scope.workspaceId !== null && row.ownerWorkspaceId === scope.workspaceId
  if (!mayWithdraw)
    throw new MarketplaceStateError(
      'Only the workspace that published a listing can unpublish it.',
      403,
    )
  if (row.withdrawnAt) return false
  db.update(marketplaceListings)
    .set({ withdrawnAt: new Date().toISOString() })
    .where(eq(marketplaceListings.id, row.id))
    .run()
  return true
}

// ── Installs ────────────────────────────────────────────────────────────────

function toRecord(row: typeof marketplaceInstalls.$inferSelect): InstallRecord {
  return {
    listingId: row.listingId,
    designId: row.designId,
    version: row.version,
    major: row.major ?? 1,
    fingerprint: row.fingerprint,
  }
}

/** The live install of a listing, or null when never installed or removed. */
export function getInstall(listingId: string, db: Db = getDb()): InstallRecord | null {
  const row = db
    .select()
    .from(marketplaceInstalls)
    .where(
      and(
        eq(marketplaceInstalls.listingId, listingId.trim()),
        isNull(marketplaceInstalls.removedAt),
      ),
    )
    .get()
  return row ? toRecord(row) : null
}

export function listInstalls(db: Db = getDb()): InstallRecord[] {
  return db
    .select()
    .from(marketplaceInstalls)
    .where(isNull(marketplaceInstalls.removedAt))
    .orderBy(asc(marketplaceInstalls.listingId))
    .all()
    .map(toRecord)
}

/**
 * The fingerprint of a design as it reads back from the store, not as it was written.
 *
 * `getDesign` returns the document with derived fields filled in (the print set and its version), which
 * the document handed to `createDesign` does not carry. A fingerprint taken before the write therefore
 * never equals the one `isEditedLocally` takes after it, and every install looked edited from the first
 * second: "Save the update as a new design" for a copy nobody touched. Falls back to the written
 * document when the row cannot be read back.
 */
function installedFingerprint(tx: Transaction, designId: string, written: DesignSystem): string {
  return docFingerprint(getDesign(designId, tx) ?? written)
}

/** Does the installed design differ from what was installed? Drives "save as new" (MKT-302 rule 6). */
export function isEditedLocally(record: InstallRecord, db: Db = getDb()): boolean {
  const doc = getDesign(record.designId, db)
  return doc ? docFingerprint(doc) !== record.fingerprint : false
}

function snapshot(tx: Transaction, designId: string, version: number, doc: DesignSystem): void {
  const payload = doc as unknown as Record<string, unknown>
  const existing = tx
    .select()
    .from(designVersions)
    .where(and(eq(designVersions.designId, designId), eq(designVersions.version, version)))
    .get()
  if (existing) {
    tx.update(designVersions)
      .set({ doc: payload, savedAt: new Date().toISOString() })
      .where(eq(designVersions.id, existing.id))
      .run()
  } else {
    tx.insert(designVersions).values({ designId, version, doc: payload }).run()
  }
  const rows = tx.select().from(designVersions).where(eq(designVersions.designId, designId)).all()
  const keep = new Set(trimHistory(rows).map((r) => r.version))
  for (const row of rows) {
    if (!keep.has(row.version)) tx.delete(designVersions).where(eq(designVersions.id, row.id)).run()
  }
}

/** Kept versions of an installed design, newest first (rollback menu). */
export function designHistory(
  designId: string,
  db: Db = getDb(),
): Array<{ version: number; savedAt: string }> {
  return db
    .select()
    .from(designVersions)
    .where(eq(designVersions.designId, designId))
    .orderBy(desc(designVersions.version))
    .all()
    .map((r) => ({ version: r.version, savedAt: r.savedAt }))
}

/**
 * Install a listing as a local design. Built-ins and id collisions install under a free copy id. Activation
 * is opt-in and refused for a listing that fails the contrast gate.
 */
export function installListing(
  listingId: string,
  opts: { activate?: boolean } = {},
  db: Db = getDb(),
): { design: DesignSystem; record: InstallRecord; activated: boolean } {
  const found = getListing(listingId, db)
  if (!found) throw new MarketplaceStateError('No such listing.', 404)
  if (found.withdrawn) throw new MarketplaceStateError('This listing is no longer available.')
  const { listing } = found
  if (opts.activate && !listing.passesAA) {
    throw new MarketplaceGateError(
      'This design fails required contrast pairs and cannot be activated.',
      listing.failingPairs,
    )
  }
  return run(db, (tx) => {
    if (getInstall(listing.id, tx)) throw new MarketplaceStateError('Already installed.')
    const taken = designIds(tx)
    const wanted = listing.id
    const designId =
      isBuiltinDesignId(wanted) || taken.includes(wanted) ? nextCopyId(wanted, taken) : wanted
    const doc = coerceDocument({ ...listing.doc, id: designId })
    createDesign({ doc, activate: false }, tx)
    const now = new Date().toISOString()
    const fingerprint = installedFingerprint(tx, designId, doc)
    const prior = tx
      .select()
      .from(marketplaceInstalls)
      .where(eq(marketplaceInstalls.listingId, listing.id))
      .get()
    if (prior) {
      tx.update(marketplaceInstalls)
        .set({
          designId,
          version: listing.version,
          major: listing.major ?? 1,
          fingerprint,
          installs: prior.installs + 1,
          removedAt: null,
          installedAt: now,
          updatedAt: now,
        })
        .where(eq(marketplaceInstalls.id, prior.id))
        .run()
    } else {
      tx.insert(marketplaceInstalls)
        .values({
          listingId: listing.id,
          designId,
          version: listing.version,
          major: listing.major ?? 1,
          fingerprint,
          installs: 1,
          installedAt: now,
          updatedAt: now,
        })
        .run()
    }
    snapshot(tx, designId, listing.version, doc)
    if (opts.activate) setActiveDesign(designId, tx)
    return { design: doc, record: getInstall(listing.id, tx)!, activated: !!opts.activate }
  })
}

/**
 * Apply a newer listing version to an installed design. A locally edited copy is never overwritten: the caller
 * must say `saveAsNew`, which installs the new version as a separate design. A document that fails validation
 * throws before anything is written, so the installed copy is untouched (MKT-302 rule 7).
 */
export function updateInstall(
  listingId: string,
  opts: { saveAsNew?: boolean } = {},
  db: Db = getDb(),
): { design: DesignSystem; record: InstallRecord; savedAsNew: boolean } {
  const found = getListing(listingId, db)
  if (!found) throw new MarketplaceStateError('No such listing.', 404)
  const { listing } = found
  return run(db, (tx) => {
    const record = getInstall(listing.id, tx)
    if (!record) throw new MarketplaceStateError('Not installed.')
    if (listing.version <= record.version) throw new MarketplaceStateError('Already up to date.')
    const edited = isEditedLocally(record, tx)
    if (edited && !opts.saveAsNew) {
      throw new MarketplaceStateError(
        'The installed copy was edited. Save the update as a new design.',
      )
    }
    const now = new Date().toISOString()
    if (edited) {
      const designId = nextCopyId(record.designId, designIds(tx))
      const doc = coerceDocument({ ...listing.doc, id: designId })
      createDesign({ doc }, tx)
      snapshot(tx, designId, listing.version, doc)
      // The original install record keeps pointing at the edited copy; the new copy is independent.
      return { design: doc, record, savedAsNew: true }
    }
    const current = getDesign(record.designId, tx)
    if (current) snapshot(tx, record.designId, record.version, current)
    const doc = coerceDocument({ ...listing.doc, id: record.designId })
    updateDesign(record.designId, { doc }, tx)
    snapshot(tx, record.designId, listing.version, doc)
    tx.update(marketplaceInstalls)
      .set({
        version: listing.version,
        major: listing.major ?? 1,
        fingerprint: installedFingerprint(tx, record.designId, doc),
        updatedAt: now,
      })
      .where(eq(marketplaceInstalls.listingId, listing.id))
      .run()
    return { design: doc, record: getInstall(listing.id, tx)!, savedAsNew: false }
  })
}

/** Restore a kept version of an installed design (MKT-302.3). The install record follows the version. */
export function rollbackInstall(
  listingId: string,
  version: number,
  db: Db = getDb(),
): { design: DesignSystem; record: InstallRecord } {
  return run(db, (tx) => {
    const record = getInstall(listingId, tx)
    if (!record) throw new MarketplaceStateError('Not installed.')
    const row = tx
      .select()
      .from(designVersions)
      .where(and(eq(designVersions.designId, record.designId), eq(designVersions.version, version)))
      .get()
    if (!row) throw new MarketplaceStateError('That version is not kept.', 404)
    const doc = coerceDocument({ ...row.doc, id: record.designId })
    updateDesign(record.designId, { doc }, tx)
    tx.update(marketplaceInstalls)
      .set({
        version,
        fingerprint: installedFingerprint(tx, record.designId, doc),
        updatedAt: new Date().toISOString(),
      })
      .where(eq(marketplaceInstalls.listingId, record.listingId))
      .run()
    return { design: doc, record: getInstall(record.listingId, tx)! }
  })
}

/**
 * The quota state a publish is checked against (MKT-204). The counters live here as listing rows:
 * live items are the rows that are not withdrawn, publish times are each row's publish and update
 * moments, and stored bytes are the documents themselves. There are no per-version rows yet, so
 * `versionTimes` stays empty and `versions_per_day` cannot be checked until versions are stored.
 */
export function publishQuotaState(db: Db = getDb()): QuotaState {
  const rows = db.select().from(marketplaceListings).all()
  const live = rows.filter((row) => row.withdrawnAt === null)
  const times = rows
    .flatMap((row) => [Date.parse(row.publishedAt), Date.parse(row.updatedAt)])
    .filter((time) => Number.isFinite(time))
    .sort((a, b) => a - b)
  const encoder = new TextEncoder()
  return {
    liveItems: live.length,
    publishTimes: times,
    versionTimes: [],
    bytes: live.reduce(
      (total, row) => total + encoder.encode(JSON.stringify(row.doc)).byteLength,
      0,
    ),
    bursts: [],
    pausedUntil: null,
  }
}

/** What publishing this document would do to its version (MKT-024), without writing anything. */
export function publishVersionPreview(
  doc: unknown,
  db: Db = getDb(),
): { created: boolean; version: number } {
  const design = coerceDocument(doc)
  const existing = db
    .select()
    .from(marketplaceListings)
    .where(eq(marketplaceListings.listingId, design.id))
    .get()
  if (!existing) return { created: true, version: 1 }
  const changed = docFingerprint(coerceDocument(existing.doc)) !== docFingerprint(design)
  return { created: false, version: changed ? existing.version + 1 : existing.version }
}

/** Remove the install: archives the design (sync has no tombstones) and frees the listing to install again. */
export function removeInstall(listingId: string, db: Db = getDb()): boolean {
  return run(db, (tx) => {
    const record = getInstall(listingId, tx)
    if (!record) return false
    archiveDesign(record.designId, tx)
    tx.update(marketplaceInstalls)
      .set({ removedAt: new Date().toISOString(), updatedAt: new Date().toISOString() })
      .where(eq(marketplaceInstalls.listingId, record.listingId))
      .run()
    return true
  })
}
