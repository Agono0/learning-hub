/**
 * Learning HUB — change summary and undo (DPT-007).
 *
 * After a settings change the reader sees what changed in words, can undo it
 * for a short window, and hears the same sentence announced. The window is
 * explicit so a stale undo cannot land after the reader has moved on.
 *
 * Owner: SET-003 (`../settings/registry`) owns defaults; this module compares
 * values and never writes storage itself.
 */
import type { SettingValue } from '../settings/registry'
import { sameValue } from './explain'

export const UNDO_WINDOW_MS = 8000

export interface SettingChange {
  id: string
  from: SettingValue
  to: SettingValue
}

export interface ChangeSummary {
  changes: SettingChange[]
  /** Epoch ms after which undo is refused. */
  undoAvailableUntil: number
  /** Catalog key for the announcement; plural form is chosen by count. */
  announcementKey: string
}

export function diffValues(
  before: Record<string, SettingValue>,
  after: Record<string, SettingValue>,
): SettingChange[] {
  const ids = new Set([...Object.keys(before), ...Object.keys(after)])
  const changes: SettingChange[] = []
  for (const id of ids) {
    const from = before[id]
    const to = after[id]
    if (from === undefined || to === undefined) continue
    if (sameValue(from, to)) continue
    changes.push({ id, from, to })
  }
  return changes
}

export function summarizeChanges(
  before: Record<string, SettingValue>,
  after: Record<string, SettingValue>,
  now: number,
  windowMs: number = UNDO_WINDOW_MS,
): ChangeSummary {
  const changes = diffValues(before, after)
  return {
    changes,
    undoAvailableUntil: now + windowMs,
    announcementKey: changes.length === 1 ? 'a11y.summary.one' : 'a11y.summary.many',
  }
}

export function canUndo(summary: ChangeSummary, now: number): boolean {
  return summary.changes.length > 0 && now <= summary.undoAvailableUntil
}

/**
 * Undo restores exactly the values that changed and leaves everything else
 * alone, so a second change made after the summary is not rolled back.
 */
export function undoChanges(
  current: Record<string, SettingValue>,
  summary: ChangeSummary,
  now: number,
): Record<string, SettingValue> {
  if (!canUndo(summary, now)) return { ...current }
  const next = { ...current }
  for (const change of summary.changes) next[change.id] = change.from
  return next
}

/** The rows the summary lists, in the order they changed (rule 1). */
export function summaryLines(summary: ChangeSummary): string[] {
  return summary.changes.map((change) => change.id)
}
