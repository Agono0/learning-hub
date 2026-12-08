/**
 * The one-way identifier a deletion writes onto an anonymised row and into the audit row: `anon-` and
 * twenty hex characters of the account id's digest (#6163).
 *
 * It lives here rather than beside the store because the revocation step has to write the same ref
 * (`workspaces.created_by`) and the store imports the revocation step, so a ref defined in the store
 * would make the two modules import each other.
 */
import { createHash } from 'node:crypto'

export function accountRef(accountId: string): string {
  return `anon-${createHash('sha256').update(accountId).digest('hex').slice(0, 20)}`
}
