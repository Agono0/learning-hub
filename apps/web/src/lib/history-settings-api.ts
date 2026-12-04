/**
 * Page-history retention settings (spec 12 HIS-022): the workspace's stored limits, the storage the
 * history takes now, the bytes each choice would keep, and the last purge.
 *
 * The routes are `/api/settings/history` (GET for the view, PUT for a change). A change that would
 * delete versions answers 409 `confirmation_required` with the count and bytes until it is sent
 * again with `confirm: true`.
 */
import { HubApiError } from './transport'
import { pagesRequest } from './pages-api'

export interface HistoryRetentionPolicy {
  maxAgeDays: number | null
  maxVersions: number
}

export interface HistorySettingsView {
  policy: HistoryRetentionPolicy
  /** VRS-007: the size cap on one page's history, in bytes. The server always sends it; a preview fixture may omit it and the section hides the choice. */
  capBytes?: number
  usage: { totalBytes: number; totalVersions: number }
  /** Per choice: the bytes and versions the stored history would keep if that choice applied now. */
  costs: { maxAgeDays: number | null; bytes: number; versions: number }[]
  lastPurge: { removedCount: number; bytesFreed: number; createdAt: number } | null
}

export interface HistorySettingsResult {
  policy: HistoryRetentionPolicy
  capBytes: number
  applied: boolean
  wouldDelete: { versions: number; bytes: number }
  freed: { versions: number; bytes: number }
}

export interface HistorySettingsPatch {
  maxAgeDays?: number | null
  maxVersions?: number
  capBytes?: number
  confirm?: boolean
}

export const readHistorySettings = (workspaceId: string) =>
  pagesRequest<HistorySettingsView>('settings/history', workspaceId)

export const writeHistorySettings = (workspaceId: string, patch: HistorySettingsPatch) =>
  pagesRequest<HistorySettingsResult>('settings/history', workspaceId, 'PUT', patch)

/**
 * The confirmation a lowering needs: the server's 409 carries the count and bytes that would go.
 * Returns null for any other failure, so the caller rethrows it.
 */
export function confirmationRequired(error: unknown): { versions: number; bytes: number } | null {
  if (!(error instanceof HubApiError) || error.status !== 409) return null
  if (error.code !== 'confirmation_required') return null
  const detail = error.detail as { wouldDelete?: { versions?: unknown; bytes?: unknown } } | null
  const versions = Number(detail?.wouldDelete?.versions)
  const bytes = Number(detail?.wouldDelete?.bytes)
  if (!Number.isFinite(versions) || !Number.isFinite(bytes)) return null
  return { versions, bytes }
}
