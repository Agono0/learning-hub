/**
 * Pre-restore snapshot files. The rules (names, retention, the size cap) live in
 * `core/backup-safety`; this file only touches the disk and the database.
 *
 * Snapshots sit next to the database in `restore-safety/`, mode 0600, written to a temporary
 * name and renamed so a crash never leaves a half file under a real id. They are the same data
 * as the database file beside them, and `backupAll` already leaves device-local secrets out.
 */
import {
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  statSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs'
import { dirname, join } from 'node:path'
import {
  canSnapshot,
  isSnapshotId,
  listSnapshots,
  pruneList,
  snapshotId,
  type SafetyReason,
  type SafetySnapshot,
} from '@learning-hub/core/backup-safety/index'
import { backupAll, resolveDbPath } from '@learning-hub/db'

export function safetyDir(): string {
  return join(dirname(resolveDbPath()), 'restore-safety')
}

function files(dir: string): { name: string; bytes: number }[] {
  try {
    return readdirSync(dir).flatMap((name) => {
      try {
        return [{ name, bytes: statSync(join(dir, name)).size }]
      } catch {
        return []
      }
    })
  } catch {
    return []
  }
}

export function listSafety(): SafetySnapshot[] {
  return listSnapshots(files(safetyDir()))
}

export class SafetyRefusal extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'SafetyRefusal'
  }
}

/** Write a snapshot of the current data. Throws SafetyRefusal when it cannot, before any restore. */
export function takeSafety(reason: SafetyReason, now: Date = new Date()): SafetySnapshot {
  const dir = safetyDir()
  let body: string
  try {
    body = JSON.stringify(backupAll(undefined, { includePrivate: true }))
  } catch {
    throw new SafetyRefusal('could not read the current data to keep a safety copy')
  }
  const bytes = Buffer.byteLength(body)
  const present = files(dir)
  const fit = canSnapshot(present, bytes)
  if (!fit.ok) throw new SafetyRefusal('the safety copies already use too much disk space')
  try {
    mkdirSync(dir, { recursive: true, mode: 0o700 })
    const id = snapshotId(reason, now)
    const tmp = join(dir, `${id}.tmp`)
    writeFileSync(tmp, body, { mode: 0o600 })
    renameSync(tmp, join(dir, id))
    for (const old of pruneList(present.filter((f) => f.name !== id))) {
      try {
        unlinkSync(join(dir, old))
      } catch {
        /* an old copy that will not delete is not worth failing the restore */
      }
    }
    return listSnapshots(files(dir)).find((s) => s.id === id)!
  } catch {
    throw new SafetyRefusal('could not write a safety copy; nothing was changed')
  }
}

/** The parsed envelope of a snapshot, or null when the id is not ours or the file is gone. */
export function readSafety(id: unknown): unknown | null {
  if (!isSnapshotId(id)) return null
  try {
    return JSON.parse(readFileSync(join(safetyDir(), id), 'utf8'))
  } catch {
    return null
  }
}
