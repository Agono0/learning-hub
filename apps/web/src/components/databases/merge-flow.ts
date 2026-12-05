import type { DatabaseState, MergeRecord } from '@learning-hub/core/databases/index'

/** The body a merge sends: the survivor, the rows it absorbs, and per-property picks. */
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

/** Sends the body with no fingerprint. Asking for the plan is the only way to obtain one. */
export type MergePreviewSend = (body: MergeRequest) => Promise<MergeResponse>

/**
 * Sends the body with the fingerprint the preview returned.
 *
 * The fingerprint is a required parameter rather than an optional field, because the route's
 * optional fingerprint means "show me the plan". A commit call site that cannot be reached
 * without one is what makes "the panel closed over a merge that never ran" unrepeatable; the
 * route keeps its optionality because that optionality is the preview.
 */
export type MergeCommitSend = (body: MergeRequest, fingerprint: string) => Promise<MergeResponse>

/** Answers whether the person accepted the summary the preview returned. */
export type MergeConfirm = (preview: MergePreview) => Promise<boolean>

export type MergeOutcome =
  | { status: 'committed'; result: MergeCommitted }
  | { status: 'declined' }
  /** The server answered the commit with a plan again: the merge was not written. */
  | { status: 'not_committed' }

/**
 * Merge one duplicate group (DBS-469). The route only plans a merge until the body carries the
 * fingerprint its preview returned, so this is two calls: preview, then the same body plus that
 * fingerprint. One call would only plan, and the page would close over nothing.
 *
 * `not_committed` is not the expected answer for a matching fingerprint — the route commits or
 * refuses with a stale-preview error — but it is reported as a state rather than thrown, so a
 * caller cannot mistake it for success and close the panel over a merge that did not happen.
 */
export async function mergeDuplicateGroup(
  input: MergeRequest,
  preview: MergePreviewSend,
  commit: MergeCommitSend,
  confirm: MergeConfirm,
): Promise<MergeOutcome> {
  const plan = await preview(input)
  if (plan.committed) return { status: 'committed', result: plan }
  if (!(await confirm(plan))) return { status: 'declined' }
  const result = await commit(input, plan.fingerprint)
  if (!result.committed) return { status: 'not_committed' }
  return { status: 'committed', result }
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
