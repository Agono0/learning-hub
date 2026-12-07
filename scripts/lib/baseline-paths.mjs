// A baseline entry that names a file which no longer exists is a failure, not a leftover: it
// silently absorbs any future finding in a file that is created at that path again, and it makes the
// "N baselined" count describe a tree that is not there.
import { existsSync } from 'node:fs'
import { join } from 'node:path'

/** The repo root a gate scans. LH_GATE_ROOT lets a test point a gate at a scratch tree. */
export function gateRoot(defaultRoot) {
  return process.env.LH_GATE_ROOT || defaultRoot
}

/** The entries whose path (the text before the first `|`) is not a file under root. */
export function missingBaselinePaths(root, entries) {
  return [...entries].filter((entry) => !existsSync(join(root, String(entry).split('|')[0])))
}
