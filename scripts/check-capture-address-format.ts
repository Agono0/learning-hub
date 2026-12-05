/**
 * Preflight: every stored, unrevoked capture address has the format the app issues.
 *
 *   LEARNING_HUB_DB=/path/to/learning-hub.db npx tsx scripts/check-capture-address-format.ts
 *   npx tsx scripts/check-capture-address-format.ts /path/to/learning-hub.db
 *
 * Exits 0 when every row conforms (or the table does not exist yet), 1 and names each offending
 * row by id and label when one does not, 2 when the database cannot be read. It opens the file
 * read-only and writes nothing. It never prints a local part: a row is named by id and label only.
 *
 * Two limits, the same as the ones on `isIssuedLocalPart` in
 * packages/core/src/capture/addresses.ts:
 * - it checks format conformance, not guessability. Guessability rests on `newAddress` (24
 *   characters from a 33-character alphabet, random, never derived from a name or counter);
 * - it does not make an address secret. A correspondent who already has an address knows it, so the
 *   format resists enumeration, not disclosure.
 * Reasoning already on record: 2d6e3ac6b (generator), 035ed1396 (table and receiver), 232daf7c0
 * (settings writer). The inbound handler refuses the same rows at request time, so this script is
 * how an operator finds them before a deploy, not the only guard. It is deliberately not a
 * migration: a migration that throws stops every open of the database.
 *
 * Fixing a listed row: the local part is the key people already have, so it is not edited in place.
 * Revoke the listed address in the capture settings and issue a new one. Revoked rows are not
 * listed, since the handler refuses them already.
 */
import Database from 'better-sqlite3'
import { existsSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { offFormatAddresses } from '../packages/core/src/capture/addresses'
import { resolveDbPath } from '../packages/db/src/paths'

export interface PreflightResult {
  code: 0 | 1 | 2
  lines: string[]
}

export function preflight(dbPath: string): PreflightResult {
  if (!existsSync(dbPath))
    return { code: 2, lines: [`capture-address-format: no database at ${dbPath}`] }
  let db: Database.Database
  try {
    db = new Database(dbPath, { readonly: true, fileMustExist: true })
  } catch (error) {
    return {
      code: 2,
      lines: [
        `capture-address-format: cannot open the database read-only: ${(error as Error).message}`,
      ],
    }
  }
  try {
    const table = db
      .prepare(
        "SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'capture_mail_addresses'",
      )
      .get()
    if (!table)
      return {
        code: 0,
        lines: ['capture-address-format: no capture_mail_addresses table, nothing to check'],
      }
    const rows = db
      .prepare(
        'SELECT id, label, local_part AS localPart FROM capture_mail_addresses WHERE revoked_at IS NULL',
      )
      .all() as { id: string; label: string; localPart: string }[]
    const odd = offFormatAddresses(rows)
    if (odd.length === 0) {
      return {
        code: 0,
        lines: [
          `capture-address-format: ${rows.length} unrevoked address(es) checked, all in the issued format`,
        ],
      }
    }
    return {
      code: 1,
      lines: [
        `capture-address-format: ${odd.length} of ${rows.length} unrevoked address(es) are not in the issued format. The inbound handler refuses them. Revoke and re-issue each from the capture settings:`,
        ...odd.map((row) => `  ${row.id}  ${row.label}`),
      ],
    }
  } finally {
    db.close()
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const result = preflight(resolveDbPath(process.argv[2]))
  const out = result.code === 0 ? console.log : console.error
  for (const line of result.lines) out(line)
  process.exit(result.code)
}
