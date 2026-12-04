/**
 * 641, where a capture came from (CAP-35, CAP-005, spec 17.06).
 *
 * Four nullable columns on `quick_captures`: `surface` (clipper, quick, share, mail ...), `source_app`
 * (the app a share came from; null reads as "unknown app"), `sender_address` (a mail item's sender,
 * never its headers) and `captured_at`. They are written when the item is created and never updated
 * (`provenanceWritableAt`). Nullable with no default, like 640: the generic sync merge binds NULL for
 * a column an older device's row does not carry, and an item stored before this migration simply has
 * no provenance to show.
 *
 * Additive and idempotent.
 */
import type { Migration } from './runner'

export const captureProvenanceMigration: Migration = {
  id: 641,
  name: 'capture-provenance',
  up(ctx) {
    ctx.addColumn('quick_captures', 'surface', 'TEXT')
    ctx.addColumn('quick_captures', 'source_app', 'TEXT')
    ctx.addColumn('quick_captures', 'sender_address', 'TEXT')
    ctx.addColumn('quick_captures', 'captured_at', 'TEXT')
  },
}
