/**
 * Page history storage (bundle 6a). One snapshot row per stored version of a page body, in
 * `page_snapshots`; restores are logged in `history_restores`. The pure rules (delta encoding,
 * collapse, diff, retention) live in `@learning-hub/core/history`.
 *
 * Callers pass a handle that is already inside a transaction when they write. `updateStoredPage`
 * (repos/pages.ts) calls `recordPageBodySnapshot` after it writes a Markdown save. Writers that do
 * not go through it are NOT snapshotted: repos/database-transfer.ts, repos/database-markdown-import.ts,
 * repos/page-note-bridge.ts and the block operations in repos/blocks.ts. A change that exposes block
 * operations to a caller, or edits one of those writers, must hook versioning in the same change.
 */
import { and, asc, desc, eq, lt } from 'drizzle-orm'
import {
  defaultRegistry,
  exportMarkdown,
  newBlockId,
  parseBlock,
  toBlockMap,
} from '@learning-hub/core/blocks/index'
import { HISTORY_CAP_BYTES, planHistoryCap } from '@learning-hub/core/history/limits'
import { PageError, type Page } from '@learning-hub/core/pages/index'
import {
  DIFF_CACHE_TTL_MS,
  DiffCache,
  HistoryError,
  MAX_NAME_CHARS,
  MAX_PINS,
  applySnapshot,
  contentHash,
  diffCacheKey,
  diffSummary,
  diffVersions,
  isHugeDiff,
  trimHugeDiff,
  documentOrder,
  encodeSnapshot,
  payloadChecksum,
  DEFAULT_RETENTION_POLICY,
  isOutsideWindow,
  normalizeRetentionPolicy,
  planRetention,
  type RetentionPolicy,
  shouldSnapshot,
  type SnapshotPageProps,
  type SnapshotPayload,
  type SnapshotReason,
  type DiffSummary,
  type StoredBlock,
  type VersionDiff,
} from '@learning-hub/core/history/index'
import { countsForVersion, type StoredChangeCounts } from '@learning-hub/core/pages/change-digest'
import { eventBus } from '@learning-hub/core/events'
import { getDb, type LearningHubDB } from '../client'
import {
  historyPurges,
  historyRestores,
  noteSystemSettings,
  pageSnapshots,
  workspacePages,
} from '../schema'
import { withTransaction } from '../transaction'
import { readPageBlocks } from './blocks'

type Row = typeof pageSnapshots.$inferSelect

export function snapshotProps(page: Page): SnapshotPageProps {
  return {
    title: page.title,
    icon: page.icon,
    cover: page.cover,
    properties: page.properties,
  }
}

function rowsOf(handle: LearningHubDB, pageId: string): Row[] {
  return handle
    .select()
    .from(pageSnapshots)
    .where(eq(pageSnapshots.pageId, pageId))
    .orderBy(asc(pageSnapshots.version))
    .all()
}

/**
 * The state after every row, in version order. A row whose checksum or JSON is damaged, or a delta
 * with no readable base, comes back null; the next full snapshot makes later rows readable again.
 */
function loadStates(rows: readonly Row[]): (Map<string, StoredBlock> | null)[] {
  let state: Map<string, StoredBlock> | null = null
  return rows.map((row) => {
    try {
      if (row.checksum !== payloadChecksum(row.blocksJson, row.removedIdsJson, row.propsJson))
        throw new HistoryError('unreadable', 'Checksum mismatch')
      const payload: SnapshotPayload = {
        kind: row.kind,
        blocks: JSON.parse(row.blocksJson) as StoredBlock[],
        removedIds: JSON.parse(row.removedIdsJson) as string[],
      }
      state = applySnapshot(row.kind === 'full' ? null : state, payload)
      return state
    } catch {
      state = null
      return null
    }
  })
}

const asBlocks = (state: Map<string, StoredBlock> | null | undefined): StoredBlock[] | null =>
  state ? documentOrder(state.values()) : null

function writeRow(
  handle: LearningHubDB,
  input: {
    id?: string
    pageId: string
    version: number
    parentVersion: number | null
    payload: SnapshotPayload
    props: SnapshotPageProps
    hash: string
    reason: SnapshotReason
    now: number
    /** The change digest this version stores, when the caller could count one. */
    counts?: StoredChangeCounts | null
  },
) {
  const blocksJson = JSON.stringify(input.payload.blocks)
  const removedIdsJson = JSON.stringify(input.payload.removedIds)
  const propsJson = JSON.stringify(input.props)
  const values = {
    parentVersion: input.parentVersion,
    kind: input.payload.kind,
    blocksJson,
    removedIdsJson,
    propsJson,
    contentHash: input.hash,
    checksum: payloadChecksum(blocksJson, removedIdsJson, propsJson),
    bytes: blocksJson.length + removedIdsJson.length + propsJson.length,
    reason: input.reason,
    createdAt: input.now,
    changeCountsJson: input.counts ? JSON.stringify(input.counts) : null,
  }
  if (input.id) {
    handle.update(pageSnapshots).set(values).where(eq(pageSnapshots.id, input.id)).run()
    return
  }
  handle
    .insert(pageSnapshots)
    .values({ id: newBlockId(), pageId: input.pageId, version: input.version, ...values })
    .run()
}

/** The workspace's retention policy: its stored limits, or the core default. Days 0 means forever. */
export function getHistoryPolicy(handle: LearningHubDB, workspaceId: string): RetentionPolicy {
  const row = handle
    .select()
    .from(noteSystemSettings)
    .where(eq(noteSystemSettings.workspaceId, workspaceId))
    .get()
  if (!row) return { ...DEFAULT_RETENTION_POLICY }
  return normalizeRetentionPolicy({
    maxAgeDays:
      row.historyRetentionDays === null || row.historyRetentionDays === undefined
        ? DEFAULT_RETENTION_POLICY.maxAgeDays
        : row.historyRetentionDays === 0
          ? null
          : row.historyRetentionDays,
    maxVersions: row.historyMaxVersions ?? DEFAULT_RETENTION_POLICY.maxVersions,
  })
}

/** The size cap on one page's history in this workspace (VRS-007): the stored one, else 5 MB. */
export function getHistoryCap(handle: LearningHubDB, workspaceId: string): number {
  const row = handle
    .select({ cap: noteSystemSettings.historyCapBytes })
    .from(noteSystemSettings)
    .where(eq(noteSystemSettings.workspaceId, workspaceId))
    .get()
  const stored = row?.cap
  return stored === null || stored === undefined ? HISTORY_CAP_BYTES : stored
}

/**
 * The versions one page's history loses: what the age and count rules name, then, while the rest
 * still weigh more than the cap, the oldest of what is left (VRS-007). A pinned version, version 1,
 * a baseline and the newest version are never cap candidates, the same protection retention gives.
 */
export function planPageRemovals(
  rows: readonly (typeof pageSnapshots.$inferSelect)[],
  now: number,
  policy: RetentionPolicy,
  capBytes: number,
): Set<number> {
  const doomed = new Set(
    planRetention(
      rows.map((r) => ({
        version: r.version,
        createdAt: r.createdAt,
        pinned: r.pinned === 1,
        reason: r.reason,
      })),
      now,
      policy,
    ),
  )
  const newest = rows.reduce((max, r) => Math.max(max, r.version), 0)
  const lines = rows
    .filter((r) => !doomed.has(r.version))
    .map((r) => ({
      id: String(r.version),
      at: r.version,
      bytes: r.bytes,
      pinned: r.pinned === 1 || r.version === 1 || r.reason === 'baseline' || r.version === newest,
    }))
  for (const line of planHistoryCap(lines, capBytes).removed) doomed.add(Number(line.id))
  return doomed
}

function pageWorkspace(handle: LearningHubDB, pageId: string): string | null {
  return (
    handle
      .select({ workspaceId: workspacePages.workspaceId })
      .from(workspacePages)
      .where(eq(workspacePages.id, pageId))
      .get()?.workspaceId ?? null
  )
}

/**
 * Rewrite the rows that follow a deleted row so every remaining chain still rebuilds the same
 * content, then delete the rows the retention plan names.
 */
function applyRetention(
  handle: LearningHubDB,
  pageId: string,
  now: number,
  policy?: RetentionPolicy,
  cause: 'sweep' | 'settings' = 'sweep',
): { removed: number; bytesFreed: number } {
  const workspaceId = pageWorkspace(handle, pageId)
  const effective =
    policy ?? (workspaceId ? getHistoryPolicy(handle, workspaceId) : DEFAULT_RETENTION_POLICY)
  const rows = rowsOf(handle, pageId)
  const doomed = planPageRemovals(
    rows,
    now,
    effective,
    workspaceId ? getHistoryCap(handle, workspaceId) : HISTORY_CAP_BYTES,
  )
  if (doomed.size === 0) return { removed: 0, bytesFreed: 0 }
  const bytesFreed = rows.filter((r) => doomed.has(r.version)).reduce((n, r) => n + r.bytes, 0)
  const states = loadStates(rows)
  const kept = rows
    .map((row, i) => ({ row, state: states[i] }))
    .filter((x) => !doomed.has(x.row.version))
  kept.forEach((entry, k) => {
    const originalIndex = rows.indexOf(entry.row)
    const before = k > 0 ? kept[k - 1] : null
    const sameBase = (before?.row.version ?? null) === (rows[originalIndex - 1]?.version ?? null)
    if (sameBase || entry.row.kind === 'full' || !entry.state) return
    const payload = encodeSnapshot(
      asBlocks(before?.state),
      asBlocks(entry.state)!,
      entry.row.version,
    )
    writeRow(handle, {
      id: entry.row.id,
      pageId,
      version: entry.row.version,
      parentVersion: before?.row.version ?? null,
      payload,
      props: JSON.parse(entry.row.propsJson) as SnapshotPageProps,
      hash: entry.row.contentHash,
      reason: entry.row.reason,
      now: entry.row.createdAt,
    })
  })
  for (const version of doomed)
    handle
      .delete(pageSnapshots)
      .where(and(eq(pageSnapshots.pageId, pageId), eq(pageSnapshots.version, version)))
      .run()
  if (workspaceId) {
    handle
      .insert(historyPurges)
      .values({
        id: newBlockId(),
        workspaceId,
        pageId,
        removedCount: doomed.size,
        bytesFreed,
        cause,
        createdAt: now,
      })
      .run()
    // HIS-022 rule 4: a purge reports the count and bytes it freed. This is the single funnel
    // every sweep goes through (the per-save sweep and the settings sweep), so one emit covers
    // both with the right cause. It fires inside the caller's transaction: the purge rows above
    // are the last writes of that transaction, and a listener exception never reaches the bus.
    eventBus.emit('history.purged', {
      workspaceId,
      pageId,
      removedCount: doomed.size,
      bytesFreed,
      cause,
    })
  }
  return { removed: doomed.size, bytesFreed }
}

/** Run the retention rules on one page now, under an explicit policy. Logs the purge. */
export function sweepPageHistory(
  handle: LearningHubDB,
  pageId: string,
  now: number,
  policy: RetentionPolicy,
  cause: 'sweep' | 'settings' = 'settings',
): { removed: number; bytesFreed: number } {
  return applyRetention(handle, pageId, now, policy, cause)
}

/**
 * Pin a version that a restore just used when it is already outside the age window, so the next
 * sweep does not delete the version the page now matches (HIS-022 rule 6). A full pin list leaves it
 * alone: the restore still worked and the limit is the user's.
 */
export function pinRestoredVersionIfOld(
  handle: LearningHubDB,
  pageId: string,
  version: number,
  now: number,
): boolean {
  const workspaceId = pageWorkspace(handle, pageId)
  const policy = workspaceId ? getHistoryPolicy(handle, workspaceId) : DEFAULT_RETENTION_POLICY
  const rows = rowsOf(handle, pageId)
  const row = rows.find((r) => r.version === version)
  if (!row || row.pinned === 1 || !isOutsideWindow(row.createdAt, now, policy)) return false
  if (rows.filter((r) => r.pinned === 1).length >= MAX_PINS) return false
  handle.update(pageSnapshots).set({ pinned: 1 }).where(eq(pageSnapshots.id, row.id)).run()
  return true
}

/**
 * Record a Markdown save. `previous` is the body before the save and `blocks` the body after it
 * (serialized blocks). The first change on a page also stores `previous` as a baseline version 1.
 * Returns the version written, or null when the content did not change.
 */
export function recordPageBodySnapshot(
  handle: LearningHubDB,
  input: {
    pageId: string
    previous: StoredBlock[]
    previousProps: SnapshotPageProps
    blocks: StoredBlock[]
    props: SnapshotPageProps
    now: number
    /** False keeps the latest snapshot even when it is recent (used before a restore). */
    collapse?: boolean
  },
): number | null {
  const hash = contentHash(input.blocks, input.props)
  let rows = rowsOf(handle, input.pageId)
  if (rows.length === 0) {
    const previousHash = contentHash(input.previous, input.previousProps)
    if (previousHash === hash) return null
    writeRow(handle, {
      pageId: input.pageId,
      version: 1,
      parentVersion: null,
      payload: encodeSnapshot(null, input.previous, 1),
      props: input.previousProps,
      hash: previousHash,
      reason: 'baseline',
      now: input.now,
    })
    rows = rowsOf(handle, input.pageId)
  }
  const latest = rows[rows.length - 1]
  const decision = shouldSnapshot({
    latest: {
      createdAt: latest.createdAt,
      reason: latest.reason,
      pinned: latest.pinned === 1,
      contentHash: latest.contentHash,
    },
    now: input.now,
    contentHash: hash,
  })
  if (decision === 'none') return null
  const states = loadStates(rows)
  const replace = decision === 'replace' && input.collapse !== false
  const baseIndex = replace ? rows.length - 2 : rows.length - 1
  const version = replace ? latest.version : latest.version + 1
  // The counts this version stores (PGS-505): the edits it made against its parent, counted once
  // here so no reader has to recompute them from the text.
  const parentRow = baseIndex >= 0 ? rows[baseIndex] : undefined
  const parentProps = parentRow ? (JSON.parse(parentRow.propsJson) as SnapshotPageProps) : null
  const counts = countsForVersion({
    previous: asBlocks(states[baseIndex]) ?? [],
    next: input.blocks,
    propsBefore: parentProps?.properties ?? {},
    propsAfter: input.props.properties ?? {},
    at: input.now,
  })
  writeRow(handle, {
    id: replace ? latest.id : undefined,
    pageId: input.pageId,
    version,
    parentVersion: rows[baseIndex]?.version ?? null,
    payload: encodeSnapshot(asBlocks(states[baseIndex]), input.blocks, version),
    props: input.props,
    hash,
    reason: 'save',
    now: input.now,
    counts,
  })
  applyRetention(handle, input.pageId, input.now)
  diffCache.dropPage(input.pageId)
  return version
}

export interface HistoryVersion {
  version: number
  createdAt: number
  reason: SnapshotReason
  kind: 'full' | 'delta'
  pinned: boolean
  name: string | null
  title: string
  bytes: number
  authorId: string
  /** False when this row is damaged, so the list can say so before the user clicks (HIS-021 rule 9). */
  restorable: boolean
}

export interface ReadVersion {
  /** The version that was read. It differs from `requested` when the requested one is damaged. */
  version: number
  requested: number
  blocks: StoredBlock[]
  props: SnapshotPageProps
  reason: SnapshotReason
  createdAt: number
  pinned: boolean
  name: string | null
  notice?: string
}

function assertHistoryPage(handle: LearningHubDB, pageId: string, workspaceId: string) {
  const page = handle
    .select()
    .from(workspacePages)
    .where(and(eq(workspacePages.id, pageId), eq(workspacePages.workspaceId, workspaceId)))
    .get()
  if (!page) throw new PageError('not_found', 'Page is unavailable')
  return page
}

/** Read one version. A damaged version falls back to the nearest earlier readable one, with a notice. */
export function readHistoryVersion(
  handle: LearningHubDB,
  pageId: string,
  version: number,
): ReadVersion {
  if (!Number.isSafeInteger(version) || version < 1)
    throw new HistoryError('invalid_version', 'Version must be a positive integer')
  const rows = rowsOf(handle, pageId)
  const index = rows.findIndex((r) => r.version === version)
  if (index < 0) throw new HistoryError('not_found', 'That version does not exist')
  const states = loadStates(rows)
  for (let i = index; i >= 0; i--) {
    const state = states[i]
    if (!state) continue
    const row = rows[i]
    return {
      version: row.version,
      requested: version,
      blocks: documentOrder(state.values()),
      props: JSON.parse(row.propsJson) as SnapshotPageProps,
      reason: row.reason,
      createdAt: row.createdAt,
      pinned: row.pinned === 1,
      name: row.name,
      notice:
        i === index
          ? undefined
          : `Version ${version} is damaged and could not be read. Showing version ${row.version}.`,
    }
  }
  throw new HistoryError(
    'unreadable',
    `Version ${version} is damaged and no earlier version can be read`,
  )
}

/**
 * Repair a broken chain (HIS-024 rule 5): rewrite the nearest earlier readable version as a fresh
 * full snapshot, then delete the unreadable rows. Readable versions are never touched, and a
 * later full snapshot makes its descendants readable again, so only the damaged span is lost. A
 * chain damaged from its first version has nothing to rebuild from and is refused.
 */
export function repairStoredPageHistory(
  pageId: string,
  workspaceId: string,
  db: LearningHubDB = getDb(),
): { repaired: boolean; baseVersion: number | null; removedVersions: number[] } {
  return withTransaction((tx) => {
    const handle = tx as unknown as LearningHubDB
    assertHistoryPage(handle, pageId, workspaceId)
    const rows = rowsOf(handle, pageId)
    const states = loadStates(rows)
    const removedVersions: number[] = []
    let baseVersion: number | null = null
    let i = 0
    while (i < rows.length) {
      if (states[i]) {
        i++
        continue
      }
      let end = i
      while (end < rows.length && !states[end]) end++
      const good = i - 1
      const base = states[good]
      if (good < 0 || !base)
        throw new HistoryError(
          'unrepairable',
          'The chain is damaged from its first version and cannot be repaired',
        )
      const row = rows[good]
      if (row.kind !== 'full') {
        const blocksJson = JSON.stringify(documentOrder(base.values()))
        const removedIdsJson = '[]'
        handle
          .update(pageSnapshots)
          .set({
            kind: 'full',
            blocksJson,
            removedIdsJson,
            checksum: payloadChecksum(blocksJson, removedIdsJson, row.propsJson),
            bytes: blocksJson.length + removedIdsJson.length + row.propsJson.length,
          })
          .where(eq(pageSnapshots.id, row.id))
          .run()
      }
      if (baseVersion === null) baseVersion = row.version
      for (const broken of rows.slice(i, end)) {
        handle.delete(pageSnapshots).where(eq(pageSnapshots.id, broken.id)).run()
        removedVersions.push(broken.version)
      }
      i = end
    }
    return { repaired: removedVersions.length > 0, baseVersion, removedVersions }
  }, db)
}

export function listStoredPageHistory(
  pageId: string,
  workspaceId: string,
  db: LearningHubDB = getDb(),
  options: { limit?: number; before?: number } = {},
): { versions: HistoryVersion[]; hasMore: boolean } {
  assertHistoryPage(db, pageId, workspaceId)
  const limit = options.limit ?? 0
  const rows = db
    .select()
    .from(pageSnapshots)
    .where(
      options.before === undefined
        ? eq(pageSnapshots.pageId, pageId)
        : and(eq(pageSnapshots.pageId, pageId), lt(pageSnapshots.version, options.before)),
    )
    .orderBy(desc(pageSnapshots.version))
    .all()
  // One extra row tells the list whether a Load more action is worth showing.
  const page = limit > 0 ? rows.slice(0, limit) : rows
  // Decoding once tells every row whether its own snapshot still reads; a damaged row is listed
  // but cannot be restored or exported, and the panel says so before the click. Deltas only read
  // in version order, and this query is newest first, so the pass runs oldest first.
  const oldestFirst = [...rows].sort((a, b) => a.version - b.version)
  const states = loadStates(oldestFirst)
  const readable = new Map(oldestFirst.map((r, i) => [r.version, states[i] != null]))
  return {
    hasMore: limit > 0 ? rows.length > limit : false,
    versions: page.map((r) => {
      let title = ''
      try {
        title = String((JSON.parse(r.propsJson) as { title?: unknown }).title ?? '')
      } catch {
        title = ''
      }
      return {
        version: r.version,
        createdAt: r.createdAt,
        reason: r.reason,
        kind: r.kind,
        pinned: r.pinned === 1,
        name: r.name,
        title,
        bytes: r.bytes,
        authorId: r.authorId,
        restorable: readable.get(r.version) === true,
      }
    }),
  }
}

export function getStoredPageVersion(
  pageId: string,
  workspaceId: string,
  version: number,
  db: LearningHubDB = getDb(),
) {
  assertHistoryPage(db, pageId, workspaceId)
  const read = readHistoryVersion(db, pageId, version)
  let markdown = ''
  let notice = read.notice
  try {
    markdown = exportMarkdown(
      defaultRegistry,
      toBlockMap(read.blocks.map((b) => parseBlock(defaultRegistry, b, pageId))),
    )
  } catch {
    notice = notice ?? 'This version could not be rendered as text.'
  }
  return {
    version: read.version,
    requested: read.requested,
    reason: read.reason,
    createdAt: read.createdAt,
    pinned: read.pinned,
    name: read.name,
    props: read.props,
    markdown,
    notice,
  }
}

/** Compare two versions by block id. Without `to`, `from` is compared with the page body now. */
const diffCache = new DiffCache<{ diff: VersionDiff; notice?: string }>({
  ttlMs: DIFF_CACHE_TTL_MS,
})

/** Drop the ten-minute diff cache. Tests call it between cases; nothing else needs to. */
export function clearStoredPageDiffCache(): void {
  diffCache.clear()
}

function renderedDiff(
  diff: VersionDiff,
  full = false,
): { diff: VersionDiff; summary: DiffSummary; truncated: boolean } {
  // A download asks for the entries a rendered diff would have left out.
  return full
    ? { diff, summary: diffSummary(diff), truncated: isHugeDiff(diff) }
    : trimHugeDiff(diff)
}

export function diffStoredPageVersions(
  pageId: string,
  workspaceId: string,
  from: number,
  to: number | null,
  db: LearningHubDB = getDb(),
  opts: { full?: boolean } = {},
): {
  from: number
  to: number | null
  diff: VersionDiff
  summary: DiffSummary
  truncated: boolean
  notice?: string
} {
  assertHistoryPage(db, pageId, workspaceId)
  // Only a pair of stored versions is cached: a diff against the body now changes on every save.
  const key = to === null ? null : diffCacheKey({ pageId, from, to })
  const cached = key === null ? undefined : diffCache.get(key)
  if (cached)
    return {
      from,
      to,
      ...renderedDiff(cached.diff, opts.full),
      ...(cached.notice === undefined ? {} : { notice: cached.notice }),
    }
  const older = readHistoryVersion(db, pageId, from)
  const newer = to === null ? null : readHistoryVersion(db, pageId, to)
  const current =
    newer === null ? (readPageBlocks(pageId, db).map((b) => ({ ...b })) as StoredBlock[]) : null
  const diff = diffVersions(older.blocks, newer ? newer.blocks : current!)
  const notice = older.notice ?? newer?.notice
  if (key !== null) diffCache.set(key, notice === undefined ? { diff } : { diff, notice })
  return {
    from: older.version,
    to: newer ? newer.version : null,
    ...renderedDiff(diff, opts.full),
    ...(notice === undefined ? {} : { notice }),
  }
}

export function pinStoredPageVersion(
  pageId: string,
  workspaceId: string,
  version: number,
  name: string | null,
  db: LearningHubDB = getDb(),
) {
  return withTransaction((tx) => {
    const handle = tx as unknown as LearningHubDB
    assertHistoryPage(handle, pageId, workspaceId)
    const clean = name === null ? null : name.trim()
    if (clean !== null && clean.length > MAX_NAME_CHARS)
      throw new HistoryError(
        'invalid_name',
        `A version name can have at most ${MAX_NAME_CHARS} characters`,
      )
    const rows = rowsOf(handle, pageId)
    const row = rows.find((r) => r.version === version)
    if (!row) throw new HistoryError('not_found', 'That version does not exist')
    if (row.pinned !== 1 && rows.filter((r) => r.pinned === 1).length >= MAX_PINS)
      throw new HistoryError('pin_limit', `A page can keep at most ${MAX_PINS} pinned versions`)
    handle
      .update(pageSnapshots)
      .set({ pinned: 1, name: clean ? clean : null })
      .where(eq(pageSnapshots.id, row.id))
      .run()
    return { version, pinned: true, name: clean ? clean : null }
  }, db)
}

export function unpinStoredPageVersion(
  pageId: string,
  workspaceId: string,
  version: number,
  db: LearningHubDB = getDb(),
) {
  return withTransaction((tx) => {
    const handle = tx as unknown as LearningHubDB
    assertHistoryPage(handle, pageId, workspaceId)
    const row = rowsOf(handle, pageId).find((r) => r.version === version)
    if (!row) throw new HistoryError('not_found', 'That version does not exist')
    handle
      .update(pageSnapshots)
      .set({ pinned: 0, name: null })
      .where(eq(pageSnapshots.id, row.id))
      .run()
    // Rule 6: unpinning returns the version to the normal retention rules, and the caller says
    // when it will be purged. `eligibleNow` runs the real plan as if a sweep ran this moment;
    // `purgeAt` is the age limit applied to this version, null when the workspace keeps forever.
    const now = Date.now()
    const policy = getHistoryPolicy(handle, workspaceId)
    const rows = rowsOf(handle, pageId).map((r) => ({
      version: r.version,
      createdAt: r.createdAt,
      pinned: r.pinned === 1,
      reason: r.reason,
    }))
    const eligibleNow = planRetention(rows, now, policy).includes(version)
    const purgeAt =
      policy.maxAgeDays === null ? null : row.createdAt + policy.maxAgeDays * 86_400_000
    return { version, pinned: false, name: null, purge: { eligibleNow, at: purgeAt } }
  }, db)
}

/** Export one version as JSON (full fidelity) or Markdown, without restoring it (HIS-027 rule 5). */
export function exportStoredPageVersion(
  pageId: string,
  workspaceId: string,
  version: number,
  format: 'json' | 'markdown',
  db: LearningHubDB = getDb(),
): {
  version: number
  requested: number
  format: 'json' | 'markdown'
  content: string
  notice?: string
} {
  assertHistoryPage(db, pageId, workspaceId)
  const read = readHistoryVersion(db, pageId, version)
  if (format === 'json')
    return {
      version: read.version,
      requested: read.requested,
      format,
      content: JSON.stringify(
        {
          pageId,
          version: read.version,
          requested: read.requested,
          reason: read.reason,
          createdAt: read.createdAt,
          pinned: read.pinned,
          name: read.name,
          props: read.props,
          blocks: read.blocks,
        },
        null,
        2,
      ),
      notice: read.notice,
    }
  let content = ''
  let notice = read.notice
  try {
    content = exportMarkdown(
      defaultRegistry,
      toBlockMap(read.blocks.map((b) => parseBlock(defaultRegistry, b, pageId))),
    )
  } catch {
    notice = notice ?? 'This version could not be rendered as text.'
  }
  return { version: read.version, requested: read.requested, format, content, notice }
}

/** Write the `restore` version and its log row. Used by restoreStoredPageVersion in repos/pages.ts. */
export function recordPageRestore(
  handle: LearningHubDB,
  input: {
    pageId: string
    fromVersion: number
    blocks: StoredBlock[]
    props: SnapshotPageProps
    now: number
    /** Set for a block-scoped restore: the ids the user chose. Absent means the whole page. */
    scope?: { blockIds: readonly string[] }
  },
): number {
  const rows = rowsOf(handle, input.pageId)
  const latest = rows[rows.length - 1]
  const version = latest.version + 1
  const states = loadStates(rows)
  writeRow(handle, {
    pageId: input.pageId,
    version,
    parentVersion: latest.version,
    payload: encodeSnapshot(asBlocks(states[states.length - 1]), input.blocks, version),
    props: input.props,
    hash: contentHash(input.blocks, input.props),
    reason: 'restore',
    now: input.now,
  })
  handle
    .insert(historyRestores)
    .values({
      id: newBlockId(),
      pageId: input.pageId,
      fromVersion: input.fromVersion,
      toVersion: version,
      scopeJson: JSON.stringify(
        input.scope
          ? { blocks: input.scope.blockIds }
          : ['body', 'title', 'icon', 'cover', 'properties'],
      ),
      createdAt: input.now,
    })
    .run()
  applyRetention(handle, input.pageId, input.now)
  diffCache.dropPage(input.pageId)
  return version
}

/**
 * Which stored versions the retention rules would delete, and what would stay. Pinned versions,
 * version 1, a baseline and the newest version are never in the list (core/history/retention).
 */
export function planStoredPageRetention(
  pageId: string,
  workspaceId: string,
  now: number = Date.now(),
  db: LearningHubDB = getDb(),
): { remove: number[]; kept: number; total: number } {
  assertHistoryPage(db, pageId, workspaceId)
  const rows = db.select().from(pageSnapshots).where(eq(pageSnapshots.pageId, pageId)).all()
  const remove = planRetention(
    rows.map((r) => ({
      version: r.version,
      createdAt: r.createdAt,
      pinned: r.pinned === 1,
      reason: r.reason,
    })),
    now,
    getHistoryPolicy(db, workspaceId),
  )
  return { remove, kept: rows.length - remove.length, total: rows.length }
}

/** Delete the versions the retention rules name, in one transaction. Returns what went. */
export function applyStoredPageRetention(
  pageId: string,
  workspaceId: string,
  now: number = Date.now(),
  db: LearningHubDB = getDb(),
): { removed: number[]; kept: number } {
  const plan = planStoredPageRetention(pageId, workspaceId, now, db)
  if (plan.remove.length > 0) {
    withTransaction((tx) => {
      // The same sweep the automatic and settings purges use: kept chains are rewritten so
      // later versions still rebuild, the purge is logged to history_purges, and
      // history.purged reports the count and bytes (HIS-022 rule 4).
      applyRetention(tx as unknown as LearningHubDB, pageId, now, undefined, 'sweep')
    }, db)
    // A purged version must not keep answering from the cache.
    diffCache.dropPage(pageId)
  }
  return { removed: plan.remove, kept: plan.kept }
}
