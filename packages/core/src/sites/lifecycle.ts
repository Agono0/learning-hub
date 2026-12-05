/**
 * Publishing, unpublishing, rotation and the cached copies we control (spec 14.4 SIT-005).
 *
 * The rule that matters: unpublishing takes the site off the internet at once and every path
 * answers the same not-found as a site that never existed. Rotation is content-preserving: the
 * include list stays, the address changes, and the old address stops working.
 */
import { SiteError } from './errors'

export const PUBLIC_ID_PREFIX = 's_'
/** 20 lowercase hex characters after the prefix: enough that guessing is not a reading strategy. */
export const PUBLIC_ID_RE = /^s_[a-z0-9]{20}$/
/** SIT-005 rule 7: an unpublished site is flagged after this long, never deleted. */
export const STALE_UNPUBLISHED_DAYS = 90
const DAY_MS = 86_400_000

export interface SiteLifecycleState {
  publicId: string | null
  publishedAt: number | null
  unpublishedAt: number | null
}

/** A site that was never published has no public id and nothing to unpublish (rule 10). */
export function canUnpublish(state: SiteLifecycleState): boolean {
  return state.publicId !== null && state.unpublishedAt === null
}

export function isPublished(state: SiteLifecycleState): boolean {
  return state.publicId !== null && state.unpublishedAt === null
}

/** A public id from 10 random bytes. Callers pass the bytes so this stays pure. */
export function newPublicId(bytes: Uint8Array): string {
  if (bytes.length < 10) throw new SiteError('invalid', 'A public id needs ten random bytes')
  let out = PUBLIC_ID_PREFIX
  for (let i = 0; i < 10; i++) out += bytes[i]!.toString(16).padStart(2, '0')
  return out
}

/**
 * The patch that takes a site down. `publicId` is cleared so the address stops resolving, and the
 * definition (root page and include list) is kept so republishing restores it (rule 6).
 */
export function unpublishPatch(now: number): {
  publicId: null
  unpublishedAt: number
  updatedAt: number
} {
  return { publicId: null, unpublishedAt: now, updatedAt: now }
}

/** Republishing keeps the include list and mints a new address, because the old one is gone. */
export function republishPatch(
  bytes: Uint8Array,
  now: number,
): { publicId: string; publishedAt: number; unpublishedAt: null; updatedAt: number } {
  return { publicId: newPublicId(bytes), publishedAt: now, unpublishedAt: null, updatedAt: now }
}

/** Rotation keeps everything except the address. */
export function rotatePatch(
  bytes: Uint8Array,
  now: number,
): { publicId: string; updatedAt: number } {
  if (bytes.length < 10) throw new SiteError('invalid', 'A public id needs ten random bytes')
  return { publicId: newPublicId(bytes), updatedAt: now }
}

/** True when a site has been down long enough to flag in the owner's settings. */
export function isStaleUnpublished(
  state: SiteLifecycleState,
  now: number,
  days = STALE_UNPUBLISHED_DAYS,
): boolean {
  return state.unpublishedAt !== null && now - state.unpublishedAt >= days * DAY_MS
}

/**
 * Every public path of a site, so a purge covers pages and assets in one action (rule 2). The
 * list is what the cache layer is asked to drop; an empty list means there is nothing to purge.
 */
export function publicPaths(publicId: string | null, slugs: readonly string[]): string[] {
  if (publicId === null) return []
  const base = `/s/${publicId}`
  return [base, `${base}/`, ...slugs.map((slug) => `${base}/${slug}`)]
}

/** A never-published site refuses unpublish with a code, not a silent no-op. */
export function assertCanUnpublish(state: SiteLifecycleState): void {
  if (state.publicId === null)
    throw new SiteError('not_published', 'This site has not been published yet')
}
