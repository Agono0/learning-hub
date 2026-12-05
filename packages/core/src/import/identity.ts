/**
 * Import identity and the repeat-import plan.
 *
 * IPT-004: importing the same folder twice must not duplicate it. Every object
 * an import creates records where it came from (source kind + a stable source
 * key), and the next import of that source matches against those records. The
 * user picks one of three behaviors; the default is skip, because doing nothing
 * is always recoverable while a duplicate page is not.
 *
 * The source key is the path inside the imported folder, lower-cased for
 * comparison only. It is ASCII-normalized (forward slashes) and never contains
 * user text, so a renamed page shows up as a new object rather than silently
 * matching an unrelated one.
 */

export type RepeatImportChoice = 'skip' | 'update' | 'copy'

export interface ExistingImportedObject {
  sourceKind: string
  sourceKey: string
  objectType: string
  objectId: number
}

export interface IncomingObjectRef {
  sourceKind: string
  sourceKey: string
}

export interface RepeatImportPlan {
  /** Objects with no match: always created. */
  create: IncomingObjectRef[]
  /** Matched objects left alone (choice "skip"). */
  skip: { incoming: IncomingObjectRef; existing: ExistingImportedObject }[]
  /** Matched objects updated in place (choice "update"). */
  update: { incoming: IncomingObjectRef; existing: ExistingImportedObject }[]
  /** Matched objects duplicated on purpose (choice "copy"). */
  copy: { incoming: IncomingObjectRef; existing: ExistingImportedObject }[]
}

/** Stable key for a Markdown page: its path inside the imported folder. */
export function sourceKeyForPage(sourcePath: string): string {
  return sourcePath.replace(/\\/g, '/').replace(/^\.\//, '').toLowerCase()
}

/** Stable key for a CSV record: the row's identity column when there is one. */
export function sourceKeyForRow(
  sourceName: string,
  identityValue: string,
  rowNumber: number,
): string {
  const id = identityValue.trim()
  return id !== ''
    ? `${sourceName.toLowerCase()}#${id.toLowerCase()}`
    : `${sourceName.toLowerCase()}#row-${rowNumber}`
}

/**
 * Split the incoming objects into create / skip / update / copy.
 *
 * Matching is exact on (sourceKind, sourceKey). Two incoming objects with the
 * same key are a defect in the caller, not something to guess about, so the
 * later one is dropped from the plan and the caller reports it.
 */
export function planRepeatImport(
  incoming: readonly IncomingObjectRef[],
  existing: readonly ExistingImportedObject[],
  choice: RepeatImportChoice,
): RepeatImportPlan {
  const byKey = new Map<string, ExistingImportedObject>()
  for (const item of existing) {
    byKey.set(`${item.sourceKind}\u0000${item.sourceKey}`, item)
  }
  const plan: RepeatImportPlan = { create: [], skip: [], update: [], copy: [] }
  const seen = new Set<string>()
  for (const item of incoming) {
    const key = `${item.sourceKind}\u0000${item.sourceKey}`
    if (seen.has(key)) continue
    seen.add(key)
    const match = byKey.get(key)
    if (!match) {
      plan.create.push(item)
      continue
    }
    if (choice === 'update') plan.update.push({ incoming: item, existing: match })
    else if (choice === 'copy') plan.copy.push({ incoming: item, existing: match })
    else plan.skip.push({ incoming: item, existing: match })
  }
  return plan
}

/**
 * A rollback may only remove objects the job created AND that nobody edited
 * afterwards (IPT-004 rule 7). `importedAt` is the time the row was written;
 * a row whose `updatedAt` is later was touched by the user and is kept.
 */
export function isRollbackSafe(row: { importedAt: string; updatedAt?: string | null }): boolean {
  if (!row.updatedAt) return true
  return row.updatedAt <= row.importedAt
}
