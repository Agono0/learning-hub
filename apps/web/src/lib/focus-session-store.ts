/**
 * Local persistence for the running focus session (AMB-2900) and the
 * interruption diagnostics buffer (AMB-2905 rule 2).
 *
 * Adapter-based (a minimal Storage surface) so it is unit-tested
 * without jsdom. The saved state holds timing and the draft only: no
 * interruption type, call, contact, app name or notification can be
 * written here by construction. The type lives only in the separate
 * diagnostics buffer, which prunes at 24 hours and is never synced.
 */

import { endFromStored } from '@learning-hub/core/focus/end/closed-recovery'
import { DIAGNOSTICS_RETENTION_HOURS } from '@learning-hub/core/focus/interruption'
import { type FocusSessionSnapshot, type SessionDraft } from '@learning-hub/core/focus/session'

export interface StorageLike {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

const STATE_KEY = 'focus.session.state.v1'
const DIAG_KEY = 'focus.interruption.diagnostics.v1'

export interface PersistedSession {
  draft: SessionDraft
  snapshot: FocusSessionSnapshot
  /** Interruption totals so far, durations only (AMB-2905 rule 1). */
  interruptions: { count: number; totalAwaySeconds: number; longestAwaySeconds: number }
}

export function saveSessionState(storage: StorageLike, state: PersistedSession): void {
  try {
    storage.setItem(STATE_KEY, JSON.stringify(state))
  } catch {
    // Storage full or blocked: the session still runs, it just cannot be restored.
  }
}

export function loadSessionState(storage: StorageLike): PersistedSession | null {
  try {
    const raw = storage.getItem(STATE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as PersistedSession
    if (!parsed?.snapshot || !parsed.draft) return null
    return parsed
  } catch {
    return null
  }
}

export function clearSessionState(storage: StorageLike): void {
  storage.removeItem(STATE_KEY)
}

/**
 * The moment the session's own duration runs out (AMB-1604 rule 1): the stored
 * start plus the planned minutes and the time the timer was not running before
 * the app closed. Null when nothing has run yet, so a session closed during its
 * countdown is only ever offered back.
 */
export function scheduledEndMs(saved: PersistedSession): number | null {
  const first = saved.snapshot.segments?.[0]
  if (!first) return null
  const startedAtMs = Date.parse(first.startedAt)
  if (!Number.isFinite(startedAtMs)) return null
  const durationSeconds =
    saved.draft.plannedMinutes * 60 +
    (saved.snapshot.breakSecondsTotal ?? 0) +
    (saved.interruptions?.totalAwaySeconds ?? 0)
  return endFromStored(startedAtMs, durationSeconds)
}

export interface DiagnosticEntry {
  atMs: number
  /** 'hidden' | 'audio' | 'lock' | 'call': local diagnostics only, never synced. */
  type: string
  seconds: number
}

/** Appends a diagnostic and prunes anything older than 24 hours. */
export function appendDiagnostic(
  storage: StorageLike,
  entry: DiagnosticEntry,
  nowMs: number,
): DiagnosticEntry[] {
  const cutoff = nowMs - DIAGNOSTICS_RETENTION_HOURS * 3600_000
  let list: DiagnosticEntry[] = []
  try {
    list = JSON.parse(storage.getItem(DIAG_KEY) ?? '[]') as DiagnosticEntry[]
  } catch {
    list = []
  }
  list = [...list.filter((e) => e.atMs >= cutoff), entry]
  try {
    storage.setItem(DIAG_KEY, JSON.stringify(list))
  } catch {
    // Diagnostics are best effort.
  }
  return list
}
