/**
 * The count of versions one item keeps, and the range a device may set (ENC-1079 rule 7).
 *
 * This module holds two numbers and imports nothing, on purpose. The settings registry needs the
 * range to describe the `vault.history.limit` row, and that registry is imported by every screen
 * that reads a stored setting. `versions.ts` is the version sealing policy and reaches the vault
 * crypto, and through it zod, from its own imports. Reading two integers must not be the reason a
 * page loads a cipher implementation, so the numbers live here and both files read them from here.
 *
 * Keep this file import-free: an import here becomes an import in every route.
 */

/** The count of versions an item keeps by default. */
export const MAX_VERSIONS_PER_ITEM = 200
/** The smallest count a device may set. */
export const MIN_VERSIONS_PER_ITEM = 10
