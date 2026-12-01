/**
 * On-device backup rotation planner (spec 27 ENC-057). Pure: it takes a list of files and a clock and says
 * what to do, so it is testable with a fake clock and a fake filesystem. The worker job and the
 * filesystem calls live elsewhere; this file decides.
 *
 * Rules (ENC-057): one automatic backup per day when the last is older than 24 hours; keep 3 files; the
 * fourth oldest is deleted only after the new file is written and verified; a file that fails verification
 * is deleted at once and the previous files stay; the folder is capped at 500 MiB (a proposal) and when
 * the cap is hit the oldest file goes first and the UI says a backup was dropped.
 */

export const ROTATION_KEEP = 3
export const ROTATION_INTERVAL_MS = 24 * 60 * 60 * 1000
/** 500 MiB, labelled a proposal in the spec. */
export const ROTATION_MAX_BYTES = 500 * 1024 * 1024

export interface BackupFileInfo {
  name: string
  /** Epoch ms the file was written. */
  createdAt: number
  bytes: number
}

/** Should an automatic backup run now? True when there is none, or the newest is 24 hours old or older. */
export function isBackupDue(files: readonly BackupFileInfo[], now: number): boolean {
  if (files.length === 0) return true
  const newest = Math.max(...files.map((f) => f.createdAt))
  return now - newest >= ROTATION_INTERVAL_MS
}

export interface RotationPlan {
  /** Names to delete, oldest first. */
  delete: string[]
  /** Names kept, newest first. */
  keep: string[]
  /** Files dropped only because of the size cap (not the count), so the UI can say so. */
  droppedForSize: string[]
}

/**
 * After a new file has been written and verified, decide what to delete. `files` includes the new file.
 * The new file is never deleted by the size rule; if it alone is over the cap it is kept and everything
 * else goes.
 */
export function planBackupRotation(
  files: readonly BackupFileInfo[],
  newest: string,
  opts: { keep?: number; maxBytes?: number } = {},
): RotationPlan {
  const keep = opts.keep ?? ROTATION_KEEP
  const maxBytes = opts.maxBytes ?? ROTATION_MAX_BYTES
  const byNewest = [...files].sort(
    (a, b) => b.createdAt - a.createdAt || (a.name < b.name ? 1 : -1),
  )
  const kept: BackupFileInfo[] = []
  const del: string[] = []
  const droppedForSize: string[] = []
  let total = 0
  for (const f of byNewest) {
    const isNew = f.name === newest
    if (kept.length >= keep) {
      del.push(f.name)
      continue
    }
    if (!isNew && kept.length > 0 && total + f.bytes > maxBytes) {
      del.push(f.name)
      droppedForSize.push(f.name)
      continue
    }
    kept.push(f)
    total += f.bytes
  }
  return {
    delete: del.reverse(),
    keep: kept.map((f) => f.name),
    droppedForSize: droppedForSize.reverse(),
  }
}

export type VerifyOutcome = { ok: true } | { ok: false }

/** What to do with a freshly written file after verification: keep and rotate, or delete it alone. */
export function afterVerification(
  files: readonly BackupFileInfo[],
  newest: string,
  outcome: VerifyOutcome,
  opts: { keep?: number; maxBytes?: number } = {},
): RotationPlan {
  if (!outcome.ok) {
    const rest = files.filter((f) => f.name !== newest).sort((a, b) => b.createdAt - a.createdAt)
    return { delete: [newest], keep: rest.map((f) => f.name), droppedForSize: [] }
  }
  return planBackupRotation(files, newest, opts)
}

/** Plain automatic backups warn once; encrypted ones never do (ENC-057 rule 5). */
export function shouldWarnPlain(passphraseSet: boolean, warnedBefore: boolean): boolean {
  return !passphraseSet && !warnedBefore
}
