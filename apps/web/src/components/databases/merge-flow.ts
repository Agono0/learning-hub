import type { DatabaseState, MergeRecord } from '@learning-hub/core/databases/index'

/** The body `applyMerge` sends: the survivor, the rows it absorbs, and per-property picks. */
export interface MergeRequest {
  survivorId: string
  absorbedIds: string[]
  picks: Record<string, string>
}

/** What the route answers when the body carries no fingerprint: a plan, nothing written. */
export interface MergePreview {
  committed: false
  record: MergeRecord
  fingerprint: string
}

/** What the route answers when the body carries the preview's fingerprint. */
export interface MergeCommitted {
  committed: true
  record: MergeRecord
  undoToken: string | null
}

export type MergeResponse = MergePreview | MergeCommitted
export type MergeSend = (body: MergeRequest & { fingerprint?: string }) => Promise<MergeResponse>
/** Answers whether the person accepted the summary the preview returned. */
export type MergeConfirm = (preview: MergePreview) => Promise<boolean>

/**
 * Merge one duplicate group (DBS-469). The route answers a preview unless the body carries the
 * fingerprint it returned, so a merge is two calls: preview, then the same body plus that
 * fingerprint. A single call would only plan the merge and report nothing was written.
 */
export async function mergeDuplicateGroup(
  input: MergeRequest,
  send: MergeSend,
  confirm: MergeConfirm,
): Promise<MergeCommitted | null> {
  const preview = await send(input)
  if (preview.committed) return preview
  if (!(await confirm(preview))) return null
  const committed = await send({ ...input, fingerprint: preview.fingerprint })
  if (!committed.committed) throw new Error('merge_not_committed')
  return committed
}

/** The preview's own record as the lines a confirm summary shows: what goes, and what is kept. */
export function mergeSummaryLines(record: MergeRecord, state: DatabaseState): string[] {
  const title = (rowId: string) => state.rows.find((r) => r.id === rowId)?.title ?? rowId
  const name = (propertyId: string) =>
    state.properties.find((p) => p.id === propertyId)?.name ?? propertyId
  const lines = [`${record.absorbedIds.map(title).join(', ')} → ${title(record.survivorId)}`]
  const kept = Object.entries(record.kept).map(
    ([propertyId, rowId]) => `${name(propertyId)}: ${title(rowId)}`,
  )
  if (kept.length) lines.push(kept.join(' · '))
  return lines
}

/** Reverse one merge by the receipt its commit returned. */
export async function undoMerge(
  undoToken: string,
  send: (body: { undoToken: string }) => Promise<unknown>,
): Promise<void> {
  await send({ undoToken })
}
