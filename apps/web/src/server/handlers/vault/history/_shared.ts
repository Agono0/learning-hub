/**
 * Shared contracts for the vault history routes (spec 27.39 ENC-380 to ENC-389, ENC-1076 to ENC-1083).
 *
 * Six routes answer for one item's versions: the list, one sealed body, a sync, a pin, the count in
 * force, and the delete that follows an item's deletion. They share the schemas and the scope rule
 * here rather than copying them, because the four refusals a person can read (no seat, no item, a pin
 * past the limit, a count outside the range) have to be the same answer on every one of them.
 *
 * ## What the routes never see
 *
 * A sealed body arrives as four opaque strings and leaves the same way. Nothing here opens, parses,
 * measures or logs a body, and no response carries one except the on-demand fetch the restored device
 * asks for by version number (ENC-388). The list is metadata only: version, author, save time and a
 * size band, which is what the panel draws and all it is allowed to draw (ENC-384 rule 1).
 *
 * ## Who may ask
 *
 * A read needs `vault.read` and a write needs `vault.write`, checked before a row is touched, and the
 * caller must hold a seat in the workspace it names. The seat is resolved from the caller's own
 * memberships rather than taken from the request, so naming someone else's workspace answers 403 and
 * not an empty list: an empty list reads as "this item never had versions", which is a different
 * claim from "not yours".
 */
import { z } from 'zod'
import { memberWorkspaces } from '@learning-hub/db/repos/workspace-admin'
import { ApiError } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import type { Principal } from '@learning-hub/core/auth/principal'

/** The largest body a version may carry, in stored ciphertext bytes (ENC-380 rule 1, 20k plaintext). */
export const MAX_VERSION_CIPHERTEXT_BYTES = 64 * 1024

/** One item, named the way the vault stores it: a workspace, a vault and an item id. */
export const itemQuerySchema = z
  .object({
    workspaceId: z.string().min(1).max(64).optional(),
    vaultId: z.string().min(1).max(120),
    itemId: z.string().min(1).max(120),
    page: z.coerce.number().int().min(1).max(1000).optional(),
  })
  .strict()

/** One version of one item, for the on-demand body fetch (ENC-388 rule 3). */
export const versionQuerySchema = itemQuerySchema.extend({
  version: z.coerce.number().int().min(1).max(1_000_000),
})

/** The four opaque strings a sealed body is: ciphertext, its nonce, and the wrapped content key. */
const sealedBodySchema = z
  .object({
    iv: z.string().min(1).max(64),
    ciphertext: z.string().min(1).max(MAX_VERSION_CIPHERTEXT_BYTES),
    wrappedKeyIv: z.string().min(1).max(64),
    wrappedKey: z.string().min(1).max(1024),
  })
  .strict()

/** One version as a device hands it over. The server stores it and cannot open it. */
export const sealedVersionSchema = sealedBodySchema.extend({
  version: z.number().int().min(1).max(1_000_000),
  savedAt: z.number().int().min(0),
  author: z.string().max(120).nullable().optional(),
  authorUnverified: z.boolean().optional(),
  pinned: z.boolean().optional(),
  restoredFrom: z.number().int().min(1).nullable().optional(),
  /**
   * The keyed hash of the plaintext, from the device's own per-vault fingerprint key (ENC-380 rule
   * 4). Hex, and never compared to anything this server can compute.
   */
  fingerprint: z.string().min(1).max(128),
  bytes: z.number().int().min(0).max(MAX_VERSION_CIPHERTEXT_BYTES),
})

/** The sync body: every version a device holds that the item may not. */
export const syncBodySchema = z
  .object({
    workspaceId: z.string().min(1).max(64).optional(),
    vaultId: z.string().min(1).max(120),
    itemId: z.string().min(1).max(120),
    versions: z.array(sealedVersionSchema).max(1000),
  })
  .strict()

/** A pin or an unpin. */
export const pinBodySchema = z
  .object({
    workspaceId: z.string().min(1).max(64).optional(),
    vaultId: z.string().min(1).max(120),
    itemId: z.string().min(1).max(120),
    version: z.number().int().min(1).max(1_000_000),
    pinned: z.boolean(),
  })
  .strict()

/**
 * The count this person asks an item to keep. Deliberately unbounded above: a number outside the
 * range is answered with the edge of the range and the sentence that names it (ENC-1079 rule 1),
 * not with a 400, because a person who typed 500 needs to read why they got 200.
 */
export const limitBodySchema = z
  .object({
    workspaceId: z.string().min(1).max(64).optional(),
    limit: z.number().int().min(0).max(1_000_000),
  })
  .strict()

/** Delete one item's whole history, in the operation that deletes the item (ENC-380 rule 6). */
export const deleteBodySchema = z
  .object({
    workspaceId: z.string().min(1).max(64).optional(),
    vaultId: z.string().min(1).max(120),
    itemId: z.string().min(1).max(120),
  })
  .strict()

/** Who is asking, and which workspace this request answers for. */
export interface VaultHistoryScope {
  principal: Principal
  actorId: string
  workspaceId: string
}

/**
 * The caller, their capability, and the workspace they hold a seat in.
 *
 * `workspaceId` from the request is honoured only when the caller is a member of it. Without one,
 * the caller's first seat answers, which is what a device with a single workspace expects.
 */
export function requireVaultHistoryScope(
  req: Request,
  capability: 'vault.read' | 'vault.write',
  namedWorkspaceId: string | null,
): VaultHistoryScope {
  const principal = requirePrincipal(req, { capability })
  const seats = memberWorkspaces(principal.actorId)
  if (seats.length === 0)
    throw new ApiError(409, 'No workspace to answer for', undefined, 'vault.no_workspace')
  const chosen = namedWorkspaceId
    ? seats.find((seat) => seat.workspaceId === namedWorkspaceId)
    : seats[0]
  if (!chosen) throw new ApiError(403, 'Not allowed', undefined, 'wrong_workspace')
  return { principal, actorId: principal.actorId, workspaceId: chosen.workspaceId }
}
