/**
 * Learning HUB headless server — VAULT HISTORY routes (spec 27.39 ENC-380 to ENC-389, ENC-1076 to
 * ENC-1083). The same rows and the same rules the web handlers serve, over the same repository, so a
 * desktop, a CLI and a browser read one history instead of three.
 *
 *   GET  /vault/history?workspaceId=&vaultId=&itemId=&page=      the version list, metadata only
 *   GET  /vault/history/body?workspaceId=&vaultId=&itemId=&version=   one sealed body (ENC-388)
 *   POST /vault/history/sync   { workspaceId, vaultId, itemId, versions, limit? }   write the missing
 *   POST /vault/history/pin    { workspaceId, vaultId, itemId, version, pinned }
 *   POST /vault/history/delete { workspaceId, vaultId, itemId }   every version, with the item
 *
 * ## Why there is no `/limit` route here
 *
 * The web surface stores the count with the person who chose it (`actor_preferences`), because a
 * signed-in person is who the count belongs to. This server has no session and no person: the caller
 * is the local install, so the count travels with the sync and is clamped here by the same
 * `normalizeVersionLimit` the web surface uses. A stored count is what the web surface reads; a
 * clamped count is what this server applies, and the answer says which edge it used.
 *
 * ## What a body is
 *
 * Ciphertext and a wrapped key. Nothing in this file opens, parses or measures a body, and the list
 * carries no preview, no exact length and no field value (ENC-384 rule 1). A caller that wants one
 * version's bytes asks for that version and gets exactly it.
 */
import { z } from 'zod'
import type { IncomingMessage, ServerResponse } from 'node:http'
import {
  versionCountHeader,
  versionListPage,
  normalizeVersionLimit,
  SEALED_VERSION_FORMAT,
  type VersionRecord,
} from '@learning-hub/core/private-vault/versions'
import {
  deleteItemHistory,
  getItemVersion,
  listItemVersions,
  setVersionPin,
  syncItemVersions,
  toVersionRecord,
} from '@learning-hub/db/repos/vault-versions'
import { jsonError, readJson, readQuery, sendJson } from '../http'
import type { Route } from './shared'

const MAX_CIPHERTEXT_BYTES = 64 * 1024

const listQuerySchema = z.object({
  workspaceId: z.string().min(1).max(64),
  vaultId: z.string().min(1).max(120),
  itemId: z.string().min(1).max(120),
  page: z.coerce.number().int().min(1).max(1000).optional(),
  /**
   * The count the caller asks for. It is clamped, never trusted: this server has no person to store
   * a count for, so the number travels with the read and the answer says which edge it used.
   */
  limit: z.coerce.number().int().min(0).max(1_000_000).optional(),
})

const bodyQuerySchema = listQuerySchema.extend({
  version: z.coerce.number().int().min(1).max(1_000_000),
})

const sealedVersionSchema = z.object({
  version: z.number().int().min(1).max(1_000_000),
  savedAt: z.number().int().min(0),
  author: z.string().max(120).nullable().optional(),
  authorUnverified: z.boolean().optional(),
  pinned: z.boolean().optional(),
  restoredFrom: z.number().int().min(1).nullable().optional(),
  fingerprint: z.string().min(1).max(128),
  bytes: z.number().int().min(0).max(MAX_CIPHERTEXT_BYTES),
  iv: z.string().min(1).max(64),
  ciphertext: z.string().min(1).max(MAX_CIPHERTEXT_BYTES),
  wrappedKeyIv: z.string().min(1).max(64),
  wrappedKey: z.string().min(1).max(1024),
})

const syncBodySchema = z.object({
  workspaceId: z.string().min(1).max(64),
  vaultId: z.string().min(1).max(120),
  itemId: z.string().min(1).max(120),
  versions: z.array(sealedVersionSchema).max(1000),
  limit: z.number().int().min(0).max(1_000_000).optional(),
})

const pinBodySchema = z.object({
  workspaceId: z.string().min(1).max(64),
  vaultId: z.string().min(1).max(120),
  itemId: z.string().min(1).max(120),
  version: z.number().int().min(1).max(1_000_000),
  pinned: z.boolean(),
})

const deleteBodySchema = z.object({
  workspaceId: z.string().min(1).max(64),
  vaultId: z.string().min(1).max(120),
  itemId: z.string().min(1).max(120),
})

/** GET /vault/history — the list, metadata only, with the count in force and why it is that one. */
function getHistory(_req: IncomingMessage, res: ServerResponse, url: URL): void {
  const q = readQuery(url, listQuerySchema)
  const ref = { workspaceId: q.workspaceId, vaultId: q.vaultId, itemId: q.itemId }
  const rows = listItemVersions(ref)
  const records: VersionRecord[] = rows.map(toVersionRecord)
  const page = versionListPage({ versions: records, page: q.page ?? 1 })
  // The pin flag comes from the row: the core's list entry is policy, not a row, and the panel draws
  // a pinned badge from it.
  const pinnedByVersion = new Map(rows.map((row) => [row.version, row.pinned === 1]))
  // Clamped here, never echoed as asked: a caller that asks for 500 keeps 200 and is told the range
  // (ENC-1079 rule 1). This server has no person to store a count for, so the number travels with
  // the request and the answer says which edge of the range it used.
  const limitState = normalizeVersionLimit(q.limit)
  sendJson(res, 200, {
    itemId: ref.itemId,
    count: versionCountHeader(records).count,
    pinned: rows.filter((row) => row.pinned === 1).length,
    limit: limitState.limit,
    limitRefusal: limitState.refusal,
    limitKey: limitState.key,
    limitParams: limitState.params,
    page: page.page,
    pages: page.pages,
    pageSize: page.pageSize,
    entries: page.entries.map((entry) => ({
      ...entry,
      pinned: pinnedByVersion.get(entry.version) === true,
    })),
    carriesContent: false,
  })
}

/** GET /vault/history/body — one sealed version, on demand (ENC-388 rule 3). */
function getHistoryBody(_req: IncomingMessage, res: ServerResponse, url: URL): void {
  const q = readQuery(url, bodyQuerySchema)
  const row = getItemVersion(
    { workspaceId: q.workspaceId, vaultId: q.vaultId, itemId: q.itemId },
    q.version,
  )
  if (!row) {
    jsonError(res, 404, 'That version is not here', undefined, 'vault.version_missing')
    return
  }
  sendJson(res, 200, {
    itemId: row.itemId,
    version: row.version,
    savedAt: row.savedAt,
    bytes: row.bytes,
    sealed: {
      v: SEALED_VERSION_FORMAT,
      iv: row.iv,
      ciphertext: row.ciphertext,
      wrappedKey: { iv: row.wrappedKeyIv, wrapped: row.wrappedKey },
    },
  })
}

/** POST /vault/history/sync — write the versions the item does not hold, then apply the count. */
async function postHistorySync(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const body = await readJson(req, syncBodySchema)
  const outcome = syncItemVersions(
    { workspaceId: body.workspaceId, vaultId: body.vaultId, itemId: body.itemId },
    body.versions,
    { limit: body.limit },
  )
  sendJson(res, 200, { itemId: body.itemId, ...outcome })
}

/** POST /vault/history/pin — pin or unpin, with the pin limit decided over the rows that exist. */
async function postHistoryPin(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const body = await readJson(req, pinBodySchema)
  const outcome = setVersionPin(
    { workspaceId: body.workspaceId, vaultId: body.vaultId, itemId: body.itemId },
    body.version,
    body.pinned,
  )
  sendJson(res, 200, { version: body.version, ...outcome })
}

/** POST /vault/history/delete — every version of one item, deleted with the item (ENC-380 rule 6). */
async function postHistoryDelete(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const body = await readJson(req, deleteBodySchema)
  const deleted = deleteItemHistory({
    workspaceId: body.workspaceId,
    vaultId: body.vaultId,
    itemId: body.itemId,
  })
  sendJson(res, 200, { itemId: body.itemId, deleted })
}

/** Route table for this area — concatenated in ./index.ts. */
export const vaultHistoryRoutes: Route[] = [
  {
    method: 'GET',
    path: '/vault/history',
    summary: 'one item’s version list, metadata only (?workspaceId=&vaultId=&itemId=&page=&limit=)',
    handler: getHistory,
  },
  {
    method: 'GET',
    path: '/vault/history/body',
    summary: 'one sealed version, on demand (?workspaceId=&vaultId=&itemId=&version=)',
    handler: getHistoryBody,
  },
  {
    method: 'POST',
    path: '/vault/history/sync',
    summary: 'write the versions an item does not hold, then apply the count',
    handler: postHistorySync,
  },
  {
    method: 'POST',
    path: '/vault/history/pin',
    summary: 'pin or unpin one version (the pin limit is enforced here)',
    handler: postHistoryPin,
  },
  {
    method: 'POST',
    path: '/vault/history/delete',
    summary: 'delete every version of one item, with the item',
    handler: postHistoryDelete,
  },
]
