/**
 * Scan history on this device (spec 17.34 QRS-006): the last few decoded payloads with their kind and
 * time, kept in localStorage beside the capture outbox and cleared by one button. A row holds the kind,
 * a short preview and the time; a Wi-Fi password and a contact card's text are never kept. Reading a
 * broken value gives an empty list and never throws.
 */
import type { ScanKind, ScanResult } from '@learning-hub/core/capture'
import { scanHistoryPreview } from '@learning-hub/core/capture'
import { currentOutboxAccount } from '@/lib/capture-outbox-store'

export const SCAN_HISTORY_LIMIT = 20
const KEY_PREFIX = 'lh.capture.scan-history.v1'

export interface ScanHistoryRow {
  kind: ScanKind
  preview: string
  at: number
}

/** One key per account on this device, so one sign-in never lists another's scans. */
export function scanHistoryKey(account: string = currentOutboxAccount()): string {
  return `${KEY_PREFIX}:${account}`
}

export function readScanHistory(account?: string): ScanHistoryRow[] {
  try {
    const raw = window.localStorage.getItem(scanHistoryKey(account))
    const parsed: unknown = raw ? JSON.parse(raw) : []
    if (!Array.isArray(parsed)) return []
    return parsed
      .filter(
        (r): r is ScanHistoryRow =>
          typeof r === 'object' &&
          r !== null &&
          typeof (r as ScanHistoryRow).kind === 'string' &&
          typeof (r as ScanHistoryRow).preview === 'string' &&
          typeof (r as ScanHistoryRow).at === 'number',
      )
      .slice(0, SCAN_HISTORY_LIMIT)
  } catch {
    return []
  }
}

/** Adds a scan at the top and keeps the newest SCAN_HISTORY_LIMIT. A blocked scan is not recorded. */
export function recordScan(
  scan: ScanResult,
  now: number = Date.now(),
  account?: string,
): ScanHistoryRow[] {
  if (scan.kind === 'blocked') return readScanHistory(account)
  const next = [
    { kind: scan.kind, preview: scanHistoryPreview(scan), at: now },
    ...readScanHistory(account),
  ].slice(0, SCAN_HISTORY_LIMIT)
  try {
    window.localStorage.setItem(scanHistoryKey(account), JSON.stringify(next))
  } catch {
    // Storage refused: the list on screen still shows this session's scans.
  }
  return next
}

export function clearScanHistory(account?: string): void {
  try {
    window.localStorage.removeItem(scanHistoryKey(account))
  } catch {
    // Nothing to clear when storage is blocked.
  }
}
