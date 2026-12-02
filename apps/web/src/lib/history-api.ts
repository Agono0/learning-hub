import type { VersionDiff } from '@learning-hub/core/history/index'
import { pagesRequest } from './pages-api'

export interface HistoryVersion {
  version: number
  createdAt: number
  reason: 'save' | 'restore' | 'baseline'
  kind: 'full' | 'delta'
  pinned: boolean
  name: string | null
  title: string
  bytes: number
  authorId: string
  /** False when the stored chain is damaged: the row is listed but cannot be restored. */
  restorable: boolean
}

export interface HistoryPreview {
  version: number
  requested: number
  reason: 'save' | 'restore' | 'baseline'
  createdAt: number
  pinned: boolean
  name: string | null
  props: { title: string; icon: string | null }
  markdown: string
  notice?: string
}

export interface HistoryDiffSummary {
  added: number
  removed: number
  moved: number
  changed: number
  unchanged: number
  formattingOnly: number
  /** Added + removed + changed: every block the two versions do not share. */
  touched: number
}

export interface HistoryDiffResult {
  from: number
  to: number | null
  diff: VersionDiff
  /** Counts for the whole diff. Complete even when `truncated` (HIS-025 rule 7). */
  summary: HistoryDiffSummary
  /** True when the diff was over the render limit, so the entries above were left out. */
  truncated: boolean
  notice?: string
}

export interface HistoryRestoreResult {
  version: number
  restoredVersion: number
  notice: string | null
  restoredFromTrash: boolean
  blocksAdded: number
  blocksReplaced: number
  blocksRemoved: number
}

const base = (pageId: string) => `pages/${encodeURIComponent(pageId)}/history`

export const listHistory = (pageId: string, workspaceId: string) =>
  pagesRequest<{ versions: HistoryVersion[] }>(base(pageId), workspaceId)

export const readHistoryPreview = (pageId: string, workspaceId: string, version: number) =>
  pagesRequest<HistoryPreview>(`${base(pageId)}/${version}`, workspaceId)

/** Without `to`, the version is compared with the page body now. */
export const diffHistory = (pageId: string, workspaceId: string, from: number, to?: number) =>
  pagesRequest<HistoryDiffResult>(
    `${base(pageId)}/diff?from=${from}${to === undefined ? '' : `&to=${to}`}`,
    workspaceId,
  )

/** The same diff as a file, for a diff too big to render (HIS-025 rule 7). */
export const diffHistoryDownloadUrl = (
  pageId: string,
  workspaceId: string,
  from: number,
  to?: number,
) =>
  `${base(pageId)}/diff?workspaceId=${encodeURIComponent(workspaceId)}&from=${from}${
    to === undefined ? '' : `&to=${to}`
  }&download=1`

export const restoreHistoryVersion = (pageId: string, workspaceId: string, version: number) =>
  pagesRequest<HistoryRestoreResult>(`${base(pageId)}/${version}/restore`, workspaceId, 'POST', {})

export const pinHistoryVersion = (
  pageId: string,
  workspaceId: string,
  version: number,
  name: string | null,
) => pagesRequest(`${base(pageId)}/${version}/pin`, workspaceId, 'POST', { name })

export const unpinHistoryVersion = (pageId: string, workspaceId: string, version: number) =>
  pagesRequest(`${base(pageId)}/${version}/pin`, workspaceId, 'DELETE')
