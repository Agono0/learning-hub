/**
 * WFD-004: never import the same file twice. Path and hash are recorded after an import, an unchanged
 * file is skipped silently, a changed file updates with a revision, a moved file keeps its identity,
 * and deleting a file never deletes an item (spec 17.12).
 */
export interface FileRecord {
  watchId: string
  path: string
  hash: string
  documentId: string
  importedAt: number
}

export type DedupeVerdict =
  | { action: 'skip'; documentId: string }
  | { action: 'update'; documentId: string; revision: true }
  | { action: 'import'; movedFrom: string | null }

/** Rules 2, 3, 4 and 6: the four outcomes, with content identity beating the path. */
export function dedupe(
  records: readonly FileRecord[],
  file: { path: string; hash: string },
): DedupeVerdict {
  const samePath = records.find((record) => record.path === file.path) ?? null
  if (samePath !== null) {
    return samePath.hash === file.hash
      ? { action: 'skip', documentId: samePath.documentId }
      : { action: 'update', documentId: samePath.documentId, revision: true }
  }
  const sameHash = records.find((record) => record.hash === file.hash) ?? null
  if (sameHash !== null) return { action: 'skip', documentId: sameHash.documentId }
  return { action: 'import', movedFrom: null }
}

/** Rule 4: a moved file keeps its identity through the hash and records the new path. */
export function recordMove(
  records: readonly FileRecord[],
  from: string,
  to: string,
): { records: FileRecord[]; moved: boolean } {
  const target = records.find((record) => record.path === from) ?? null
  if (target === null) return { records: [...records], moved: false }
  return {
    records: records.map((record) => (record.path === from ? { ...record, path: to } : record)),
    moved: true,
  }
}

/** Rule 5: a file gone from the folder leaves its item alone. */
export function onFileDeleted(): { deleteItem: false; record: 'kept' } {
  return { deleteItem: false, record: 'kept' }
}

/** Rule 6: two files with the same content are one document, and both paths are listed on it. */
export function sourcePaths(records: readonly FileRecord[], documentId: string): string[] {
  return records.filter((record) => record.documentId === documentId).map((record) => record.path)
}

/** Rule 7: re-adding the same folder keeps the records, so nothing doubles. */
export function reAddWatch(records: readonly FileRecord[], watchId: string): FileRecord[] {
  return records.filter((record) => record.watchId === watchId)
}
