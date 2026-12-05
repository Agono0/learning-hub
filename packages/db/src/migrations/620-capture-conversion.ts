/**
 * 620, the conversion a capture keeps (CNV-001, spec 17.09).
 *
 * A captured page is converted to text by the fidelity converter, which reports what the conversion
 * dropped. Until now that report had nowhere to live, so a caller either threw it away or kept a
 * single number. Four nullable columns on the synced `quick_captures` table:
 *
 * - `conversion_loss`: the per-kind counts as JSON (`{"link":3,"table":1}`), so the item's report can
 *   list each kind with its own count instead of one global number (rule 6).
 * - `conversion_state`: `clean`, `lossy` or `degraded` (rule 5). Null on a row that was never
 *   converted, which is every capture typed by hand.
 * - `source_chars` and `text_chars`: what went in and what came out, the two counts the report shows
 *   (CNV-007 rule 4).
 *
 * Number 620: this was written as 619 and renumbered at merge, because lane 19's capture mail
 * receiver merged 619 (`619-capture-mail.ts`, five tables) while this was in review. Additive and
 * idempotent.
 *
 * All four are nullable on purpose, the same reason as 057, 230 and 524: the generic sync merge binds
 * NULL for a column an older device's row does not carry, and a hand-typed capture has no conversion.
 * Additive and idempotent.
 */
import type { Migration } from './runner'

export const captureConversionMigration: Migration = {
  id: 620,
  name: 'capture-conversion',
  up(ctx) {
    ctx.addColumn('quick_captures', 'conversion_loss', 'TEXT')
    ctx.addColumn('quick_captures', 'conversion_state', 'TEXT')
    ctx.addColumn('quick_captures', 'source_chars', 'INTEGER')
    ctx.addColumn('quick_captures', 'text_chars', 'INTEGER')
  },
}
