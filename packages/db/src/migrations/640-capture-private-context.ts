/**
 * 640, a capture made in a private window says so (CAP-27, CPA-005, spec 17.11).
 *
 * `quick_captures.private_context` is 1 when the extension clipped the page from an incognito or
 * private window. The inbox shows a badge for it, sync refuses it, and an export leaves it out unless
 * the person turns the switch on. Nullable with a default of 0, like 057, 230 and 620: the generic sync
 * merge binds NULL for a column an older device's row does not carry, and null reads as false.
 *
 * Additive and idempotent.
 */
import type { Migration } from './runner'

export const capturePrivateContextMigration: Migration = {
  id: 640,
  name: 'capture-private-context',
  up(ctx) {
    ctx.addColumn('quick_captures', 'private_context', 'INTEGER DEFAULT 0')
  },
}
