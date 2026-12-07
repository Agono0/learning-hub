import { isIssuedLocalPart } from '@learning-hub/core/capture/addresses'
import type { Migration } from './runner'

/**
 * 756, a check and not a change: every stored capture address has the format the app issues.
 *
 * The address's local part is the lookup key for inbound mail. `newAddress` issues 24 random
 * characters from a fixed alphabet; the only app code that writes the column uses it. This step
 * reads every row and throws, naming the row ids and labels (never the local parts), if any row is
 * not in that format. The runner records a migration only when it completes, so a failure repeats
 * on every open until the row is fixed. That is deliberate: a row written some other way (a hand
 * insert, an import) is a weaker address than the rest.
 *
 * How an operator fixes a refusal: the local part is the key people already have, so it cannot be
 * edited in place. Revoke the listed address and issue a new one from the capture settings, one at a
 * time; the revoked row can then be deleted. Nothing is rewritten by this step.
 *
 * Writes nothing. Idempotent. A database with no `capture_mail_addresses` table passes.
 */
export const captureAddressFormatMigration: Migration = {
  id: 756,
  name: 'capture-address-format',
  up(ctx) {
    if (!ctx.hasTable('capture_mail_addresses')) return
    const rows = ctx.raw
      .prepare('SELECT id, label, local_part FROM capture_mail_addresses')
      .all() as {
      id: string
      label: string
      local_part: string
    }[]
    const odd = rows.filter((r) => !isIssuedLocalPart(r.local_part))
    if (odd.length === 0) return
    const listed = odd
      .slice(0, 20)
      .map((r) => `${r.id} (${r.label})`)
      .join(', ')
    throw new Error(
      `capture-address-format: ${odd.length} stored capture address(es) are not in the issued format (24 characters from the issued alphabet): ${listed}. Revoke and re-issue each one from the capture settings; the local part cannot be edited in place.`,
    )
  },
}
